"use client";

// CollectionExplorer — the one interactive island on a collection page
// (issue #1162). The grid itself is SERVER-RENDERED by collection-view.tsx;
// this island adds, on top of that DOM:
//   - a search box (EN/JA aware via normalizeSearchText), group chips, a live
//     result count and the empty state;
//   - a grid artwork-size control, persisted like the catalog tile size;
//   - keyboard navigation over the visible cells (roving tabindex; arrows
//     move by visual row/column, Home/End) with selection following focus;
//   - the details panel: artwork cloned from the SSR cell at every inspection
//     size, EN/JA labels, keywords, group, and copy buttons for the id and the
//     filled usage snippets;
//   - URL state (`?q=` and `#item-<id>`), carried over the variant links.
//
// No host renderer runs here: artwork is cloned from the server markup, so
// the island bundle never contains the host's icon library. The toolbar and
// panel render `hidden` until activation, so a reader without JavaScript never
// sees a control that cannot work.

import { computed, For, getScope, Show, signal, type Description } from "@takazudo/zfb/zudo-react";
import { copyText } from "../code-panel/copy-text.js";
import {
  ATTR_COLLECTION_SIZE,
  LS_COLLECTION_SIZE,
  fillSnippet,
  isGridKey,
  itemAnchorId,
  itemSearchText,
  matchesQuery,
  nextCellIndex,
} from "./model.js";
import type { CollectionAltLabel, CollectionSnippet } from "./types.js";

export interface CollectionExplorerProps {
  collection: string;
  title: string;
  variant: string | null;
  variantLabel: string | null;
  total: number;
  groups: string[];
  gridSizes: number[];
  defaultGridSize: number;
  inspectSizes: number[];
  snippets: CollectionSnippet[];
}

interface SelectedItem {
  id: string;
  label: string;
  altLabels: CollectionAltLabel[];
  keywords: string[];
  group: string;
  description: string;
  art: string;
}

const ROOT_SELECTOR = "[data-sg-coll]";
const CELL_SELECTOR = "[data-sg-coll-item]";
const PANEL_SELECTOR = "[data-sg-coll-panel]";
const REVEAL_GAP_PX = 8;

function parseJsonList<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

function readItem(cell: HTMLElement): SelectedItem {
  return {
    id: cell.dataset.id ?? "",
    label: cell.dataset.label ?? "",
    altLabels: parseJsonList<CollectionAltLabel>(cell.dataset.alt),
    keywords: parseJsonList<string>(cell.dataset.keywords),
    group: cell.dataset.group ?? "",
    description: cell.querySelector(".sg-coll-note")?.textContent ?? "",
    // Comments are dropped: hydration boundary markers (`zr:1:`) are reserved
    // in rawHtml, and artwork never needs comments to draw.
    art: (cell.querySelector("[data-sg-coll-art]")?.innerHTML ?? "").replace(/<!--[\s\S]*?-->/g, ""),
  };
}

/** The element the filter hides: the cell's list item. */
function holderOf(cell: HTMLElement): HTMLElement {
  return cell.closest<HTMLElement>("li") ?? cell;
}

function idFromHash(hash: string): string | null {
  const match = /^#item-(.+)$/.exec(hash);
  return match ? decodeURIComponent(match[1]!) : null;
}

export default function CollectionExplorer(props: CollectionExplorerProps): Description {
  const { collection, title, variant, total, groups, gridSizes, defaultGridSize, inspectSizes, snippets } = props;
  const scope = getScope();
  const active = signal(false);
  const query = signal("");
  const activeGroup = signal<string | null>(null);
  const visibleCount = signal(total);
  const gridSize = signal(defaultGridSize);
  const selected = signal<SelectedItem | null>(null);
  let revealFrame = 0;
  const copiedKey = signal<string | null>(null);
  const announcement = signal("");
  const inputRef = { current: null as HTMLInputElement | null };
  let copyTimer: number | undefined;

  const root = (): HTMLElement | null => document.querySelector<HTMLElement>(ROOT_SELECTOR);
  const cells = (): HTMLElement[] => [...(root()?.querySelectorAll<HTMLElement>(CELL_SELECTOR) ?? [])];
  const visibleCells = (): HTMLElement[] => cells().filter((cell) => !holderOf(cell).hidden);
  const haystacks = new WeakMap<HTMLElement, string>();
  const haystackOf = (cell: HTMLElement): string => {
    let text = haystacks.get(cell);
    if (text === undefined) {
      const item = readItem(cell);
      text = itemSearchText({ ...item, group: item.group || undefined, description: item.description || undefined });
      haystacks.set(cell, text);
    }
    return text;
  };
  const cellById = (id: string): HTMLElement | null =>
    root()?.querySelector<HTMLElement>(`#${CSS.escape(itemAnchorId(id))}`) ?? null;

  /** Roving tabindex: exactly one visible cell is in the tab order. */
  function setTabStop(target: HTMLElement | null): void {
    const visible = visibleCells();
    const stop = target && visible.includes(target) ? target : (visible[0] ?? null);
    for (const cell of cells()) cell.tabIndex = cell === stop ? 0 : -1;
  }

  function syncUrl(): void {
    const url = new URL(window.location.href);
    if (query.value.trim()) url.searchParams.set("q", query.value.trim());
    else url.searchParams.delete("q");
    url.hash = selected.value ? itemAnchorId(selected.value.id) : "";
    const next = url.pathname + url.search + url.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(window.history.state, "", next);
    }
    // Carry the search and the selection across variant switches.
    for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-sg-coll-variant]")) {
      const target = new URL(link.href, window.location.href);
      target.search = url.search;
      target.hash = url.hash;
      link.href = target.pathname + target.search + target.hash;
    }
  }

  function select(cell: HTMLElement | null, { focus = false }: { focus?: boolean } = {}): void {
    for (const other of cells()) other.removeAttribute("aria-current");
    if (!cell) {
      selected.value = null;
      syncUrl();
      return;
    }
    cell.setAttribute("aria-current", "true");
    selected.value = readItem(cell);
    setTabStop(cell);
    if (focus) cell.focus({ preventScroll: true });
    syncUrl();
    reveal(cell);
  }

  // Keep the selected cell in view and, below the panel breakpoint, clear of
  // the fixed bottom sheet so focus is never obscured (WCAG 2.2 SC 2.4.11).
  function reveal(cell: HTMLElement): void {
    window.cancelAnimationFrame(revealFrame);
    revealFrame = window.requestAnimationFrame(() => {
      if (scope.abortSignal.aborted || !cell.isConnected) return;
      cell.scrollIntoView({ block: "nearest" });
      const panel = document.querySelector<HTMLElement>(PANEL_SELECTOR);
      if (!panel || getComputedStyle(panel).position !== "fixed") return;
      const sheetTop = panel.getBoundingClientRect().top;
      const overlap = cell.getBoundingClientRect().bottom + REVEAL_GAP_PX - sheetTop;
      if (overlap > 0) window.scrollBy({ top: overlap, behavior: "instant" });
    });
  }

  function closeDetails(): void {
    const id = selected.value?.id;
    select(null);
    const cell = id ? cellById(id) : null;
    if (cell) {
      setTabStop(cell);
      cell.focus();
    }
  }

  async function copy(key: string, text: string, what: string): Promise<void> {
    const ok = await copyText(text);
    if (scope.abortSignal.aborted) return;
    announcement.value = ok ? `Copied ${what}` : `Could not copy ${what}`;
    if (!ok) return;
    copiedKey.value = key;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copiedKey.value = null;
    }, 1400);
  }

  function applyGridSize(size: number): void {
    gridSize.value = size;
    document.documentElement.setAttribute(ATTR_COLLECTION_SIZE, String(size));
    try {
      localStorage.setItem(LS_COLLECTION_SIZE, String(size));
    } catch {
      /* private mode — the attribute still applies */
    }
  }

  scope.onActivate(() => {
    const signalOpt = { signal: scope.abortSignal };
    const params = new URLSearchParams(window.location.search);
    query.value = params.get("q") ?? "";

    const restored = Number(document.documentElement.getAttribute(ATTR_COLLECTION_SIZE));
    if (gridSizes.includes(restored)) gridSize.value = restored;
    else document.documentElement.removeAttribute(ATTR_COLLECTION_SIZE);

    const initial = idFromHash(window.location.hash);
    const initialCell = initial ? cellById(initial) : null;
    if (initialCell) select(initialCell);
    else setTabStop(null);

    const gridRoot = root();
    gridRoot?.addEventListener(
      "click",
      (event) => {
        const cell = (event.target as Element | null)?.closest<HTMLElement>(CELL_SELECTOR);
        if (!cell || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(cell, { focus: true });
      },
      signalOpt,
    );
    // The source link follows the cell in tab order. It can fall under
    // the mobile sheet even when the selected cell is fully visible.
    gridRoot?.addEventListener(
      "focusin",
      (event) => {
        const target = event.target;
        if (selected.value && target instanceof HTMLElement && target.matches(".sg-coll-reference")) reveal(target);
      },
      signalOpt,
    );
    gridRoot?.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && selected.value && (event.target as Element)?.matches(".sg-coll-reference")) {
          event.preventDefault();
          select(null);
          return;
        }
        const cell = (event.target as Element | null)?.closest<HTMLElement>(CELL_SELECTOR);
        if (!cell) return;
        if (event.key === " ") {
          event.preventDefault();
          select(cell, { focus: true });
          return;
        }
        if (event.key === "Escape" && selected.value) {
          event.preventDefault();
          closeDetails();
          return;
        }
        if (!isGridKey(event.key) || event.altKey || event.metaKey) return;
        const visible = visibleCells();
        const index = nextCellIndex(
          visible.map((c) => c.getBoundingClientRect()),
          visible.indexOf(cell),
          event.key,
        );
        const target = visible[index];
        if (!target) return;
        event.preventDefault();
        select(target, { focus: true });
      },
      signalOpt,
    );

    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && selected.value && (event.target as Element | null)?.closest("[data-sg-coll-panel]")) {
          event.preventDefault();
          closeDetails();
          return;
        }
        if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
        const target = event.target as HTMLElement | null;
        if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
        event.preventDefault();
        inputRef.current?.focus();
      },
      signalOpt,
    );

    active.value = true;
    return () => window.clearTimeout(copyTimer);
  });

  // Filter the SSR grid whenever the query or the group changes.
  scope.effect(() => {
    const q = query.value;
    const group = activeGroup.value;
    if (!active.value) return;
    const gridRoot = root();
    if (!gridRoot) return;
    let shown = 0;
    for (const cell of cells()) {
      const visible = (group === null || cell.dataset.group === group) && matchesQuery(haystackOf(cell), q);
      holderOf(cell).hidden = !visible;
      if (visible) shown++;
    }
    for (const section of gridRoot.querySelectorAll<HTMLElement>("[data-sg-coll-section]")) {
      section.hidden = ![...section.querySelectorAll<HTMLElement>(CELL_SELECTOR)].some((c) => !holderOf(c).hidden);
    }
    const empty = gridRoot.querySelector<HTMLElement>("[data-sg-coll-empty]");
    if (empty) empty.hidden = shown !== 0;
    visibleCount.value = shown;
    const current = selected.value ? cellById(selected.value.id) : null;
    setTabStop(current && !holderOf(current).hidden ? current : null);
    syncUrl();
  });

  const summary = computed(() =>
    query.value.trim() === "" && activeGroup.value === null
      ? `${total} item${total === 1 ? "" : "s"}`
      : `${visibleCount.value} of ${total} shown`,
  );
  const hasSelection = computed(() => selected.value !== null);
  const art = computed(() => selected.value?.art ?? "");
  const altLabels = computed(() => selected.value?.altLabels ?? []);

  function CopyButton({ copyKey, text, what }: { copyKey: string; text: () => string; what: string }): Description {
    return (
      <button
        type="button"
        class="sg-copy-btn"
        data-copied={computed(() => (copiedKey.value === copyKey ? "" : null))}
        aria-label={`Copy ${what}`}
        on:click={() => void copy(copyKey, text(), what)}
      >
        {computed(() => (copiedKey.value === copyKey ? "Copied" : "Copy"))}
      </button>
    );
  }

  return (
    <>
      <div class="sg-coll-toolbar" data-sg-coll-toolbar hidden={computed(() => !active.value)}>
        <div class="sg-filter-row">
          <div class="sg-search-field">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              class="text-sg-muted"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              modelValue={query}
              on:input={(e) => {
                if (e.target instanceof HTMLInputElement) query.value = e.target.value;
              }}
              on:keydown={(e) => {
                if (e.key === "Escape" && query.value !== "") {
                  e.preventDefault();
                  query.value = "";
                } else if (e.key === "ArrowDown") {
                  const first = visibleCells()[0];
                  if (first) {
                    e.preventDefault();
                    setTabStop(first);
                    first.focus();
                  }
                }
              }}
              placeholder={`Search ${title}…  ( / )`}
              aria-label={`Search ${title} by name, label or keyword`}
              class="sg-search-input"
              autocomplete="off"
              spellcheck={false}
            />
            <Show when={computed(() => query.value !== "")}>
              {() => (
                <button
                  type="button"
                  class="sg-search-clear"
                  on:click={() => {
                    query.value = "";
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </Show>
          </div>
          <span class="text-xs text-sg-muted" aria-live="polite" data-sg-coll-count>
            {summary}
          </span>
          {gridSizes.length > 1 ? (
            <div class="sg-seg" role="group" aria-label="Artwork size">
              {gridSizes.map((size) => (
                <button
                  type="button"
                  class="sg-seg-btn"
                  aria-pressed={computed(() => gridSize.value === size)}
                  on:click={() => applyGridSize(size)}
                >
                  {size}px
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {groups.length > 1 ? (
          <div class="sg-chip-row" role="group" aria-label="Filter by group">
            <button
              type="button"
              class="sg-chip"
              aria-pressed={computed(() => activeGroup.value === null)}
              on:click={() => {
                activeGroup.value = null;
              }}
            >
              All
            </button>
            {groups.map((group) => (
              <button
                type="button"
                class="sg-chip"
                aria-pressed={computed(() => activeGroup.value === group)}
                on:click={() => {
                  activeGroup.value = activeGroup.value === group ? null : group;
                }}
              >
                {group}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <aside
        class="sg-coll-panel"
        data-sg-coll-panel
        data-open={computed(() => (selected.value ? "" : null))}
        aria-label="Item details"
        hidden={computed(() => !active.value)}
      >
        <Show
          when={hasSelection}
          fallback={() => (
            <p class="sg-coll-panel-hint">Select an item to inspect its sizes, labels and usage. Arrow keys move between items.</p>
          )}
        >
          {() => (
            <div class="sg-coll-details" data-sg-coll-details>
              <div class="sg-coll-details-head">
                <h2 class="sg-coll-details-title">{computed(() => selected.value?.label ?? "")}</h2>
                <button
                  type="button"
                  class="sg-coll-close"
                  aria-label="Close details"
                  on:click={closeDetails}
                >
                  ×
                </button>
              </div>
              <div class="sg-coll-stage" data-sg-coll-stage>
                <span class="sg-coll-art sg-coll-stage-art" aria-hidden="true" rawHtml={art} />
              </div>
              <ul class="sg-coll-sizes" role="list" aria-label="Sizes">
                {inspectSizes.map((size) => (
                  <li class="sg-coll-size" data-sg-coll-size-sample={size}>
                    <span class="sg-coll-size-frame">
                      <span class="sg-coll-art" style={`--sg-coll-art-n:${size}`} aria-hidden="true" rawHtml={art} />
                    </span>
                    <span class="sg-coll-size-label">{size}</span>
                  </li>
                ))}
              </ul>
              <dl class="sg-coll-facts">
                <dt>ID</dt>
                <dd class="sg-coll-fact-row">
                  <code data-sg-coll-detail-id>{computed(() => selected.value?.id ?? "")}</code>
                  <CopyButton copyKey="id" what="ID" text={() => selected.value?.id ?? ""} />
                </dd>
                <Show when={computed(() => (selected.value?.altLabels.length ?? 0) > 0)}>
                  {() => (
                    <>
                      <dt>Labels</dt>
                      <dd>
                        <ul class="sg-coll-labels" role="list">
                          <li>{computed(() => selected.value?.label ?? "")}</li>
                          <For each={altLabels} by={(alt) => `${alt.lang}:${alt.text}`}>
                            {(alt) => (
                              <li lang={computed(() => alt.value.lang)}>
                                {computed(() => alt.value.text)}{" "}
                                <span class="sg-coll-lang">{computed(() => alt.value.lang)}</span>
                              </li>
                            )}
                          </For>
                        </ul>
                      </dd>
                    </>
                  )}
                </Show>
                <Show when={computed(() => Boolean(selected.value?.group))}>
                  {() => (
                    <>
                      <dt>Group</dt>
                      <dd>{computed(() => selected.value?.group ?? "")}</dd>
                    </>
                  )}
                </Show>
                <Show when={computed(() => Boolean(selected.value?.description))}>
                  {() => (
                    <>
                      <dt>Note</dt>
                      <dd>{computed(() => selected.value?.description ?? "")}</dd>
                    </>
                  )}
                </Show>
                <Show when={computed(() => (selected.value?.keywords.length ?? 0) > 0)}>
                  {() => (
                    <>
                      <dt>Keywords</dt>
                      <dd class="sg-coll-keywords">{computed(() => (selected.value?.keywords ?? []).join(", "))}</dd>
                    </>
                  )}
                </Show>
              </dl>
              {snippets.length > 0 ? (
                <div class="sg-coll-snippets">
                  {snippets.map((snippet, index) => {
                    const code = computed(() =>
                      fillSnippet(snippet.template, { id: selected.value?.id ?? "", variant, collection }),
                    );
                    return (
                      <div class="sg-coll-snippet">
                        <div class="sg-coll-snippet-head">
                          <span class="sg-coll-snippet-label">{snippet.label}</span>
                          <CopyButton copyKey={`snippet-${index}`} what={snippet.label} text={() => code.value} />
                        </div>
                        <pre class="sg-coll-snippet-code">
                          <code>{code}</code>
                        </pre>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </Show>
        <p class="sg-coll-sr" aria-live="polite" data-sg-coll-announce>
          {announcement}
        </p>
      </aside>
    </>
  );
}
