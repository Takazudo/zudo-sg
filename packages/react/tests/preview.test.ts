// @vitest-environment happy-dom
import { createElement, useEffect, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { externalCatalogKey } from "@takazudo/zudo-sg/registry/external-catalog";
import {
  createReactPreview,
  defineStory,
  type StoryVariant,
  type StoryWrapperProps,
} from "../src/index.js";

const identity = { slug: "counter", variant: "Primary" };
const key = externalCatalogKey(identity.slug, identity.variant);
const cleanup = vi.fn();

function Counter({ label }: { label: string }) {
  const [count, setCount] = useState(0);
  useEffect(
    () => () => {
      cleanup();
    },
    [],
  );
  if (label === "fail") throw new Error("Invalid label");
  return createElement("button", { onClick: () => setCount(count + 1) }, label, " ", count);
}

const story = {
  default: defineStory({
    title: "Widgets/Counter",
    component: Counter,
    controls: { label: { type: "text" } },
    wrapper: ({ children, theme }: StoryWrapperProps) =>
      createElement("main", { className: theme }, children),
  }),
  Primary: { props: { label: "Count" } } satisfies StoryVariant<typeof Counter>,
};

const runtimes: ReturnType<typeof createReactPreview>[] = [];
function start(load: () => Promise<Record<string, unknown>> = async () => story) {
  const container = document.body.appendChild(document.createElement("div"));
  const runtime = createReactPreview({ container, loaders: { [key]: load }, identity });
  runtimes.push(runtime);
  function send(sequence: number, type: string, fields: Record<string, unknown>) {
    const data = {
      v: 1,
      runtimeVersion: 1,
      ...runtime.getSnapshot().identity,
      sequence,
      type,
      ...fields,
    };
    window.dispatchEvent(
      new MessageEvent("message", { source: window.parent, origin: location.origin, data }),
    );
  }
  return { runtime, container, send };
}

afterEach(async () => {
  await Promise.all(runtimes.splice(0).map((runtime) => runtime.dispose()));
  cleanup.mockClear();
  delete document.documentElement.dataset.theme;
  document.body.replaceChildren();
});

it("retains hooks, focus and wrapper on edits, replaces props, and disposes only for full reset", async () => {
  const { runtime, container, send } = start();
  await runtime.whenStable();
  const button = container.querySelector("button")!;
  button.focus();
  button.click();
  await vi.waitFor(() => expect(button.textContent).toBe("Count 1"));
  send(0, "sg:updateProps", { props: { label: "Edited" } });
  send(1, "sg:setTheme", { theme: "dark" });
  send(0, "sg:updateProps", { props: { label: "Stale" } });
  await runtime.whenStable();
  expect(document.activeElement).toBe(button);
  expect(button.textContent).toBe("Edited 1");
  expect(container.querySelector("main")?.className).toBe("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  send(2, "sg:updateProps", { props: {} });
  await runtime.whenStable();
  expect(button.textContent).toBe("Count 1");
  expect(cleanup).not.toHaveBeenCalled();
  send(3, "sg:resetFixture", { nextGeneration: 1 });
  await runtime.whenStable();
  send(4, "sg:updateProps", { props: { label: "Stale" }, generation: 0 });
  await runtime.whenStable();
  expect(container.querySelector("main.dark")?.textContent).toBe("Count 0");
  expect(cleanup).toHaveBeenCalledTimes(1);
  await runtime.dispose();
  await runtime.dispose();
  expect(cleanup).toHaveBeenCalledTimes(2);
  expect(container.childNodes).toHaveLength(0);
});

it("displays an actionable render failure and retries on the next prop snapshot", async () => {
  const { runtime, send, container } = start();
  await runtime.whenStable();
  send(0, "sg:updateProps", { props: { label: "fail" } });
  await expect(runtime.whenStable()).rejects.toThrow();
  expect(runtime.getSnapshot().error?.code).toBe("render");
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Invalid label");
  send(1, "sg:updateProps", { props: { label: "Recovered" } });
  await runtime.whenStable();
  expect(container.textContent).toBe("Recovered 0");
  expect(document.querySelector('[role="alert"]')).toBeNull();
});

it("can render a React-owned fixture with a callback", async () => {
  const click = vi.fn();
  const { runtime, container } = start(async () => ({
    ...story,
    Primary: {
      ...story.Primary,
      render: ({ label }: { label: string }) => createElement("button", { onClick: click }, label),
    } satisfies StoryVariant<typeof Counter>,
  }));
  await runtime.whenStable();
  container.querySelector("button")!.click();
  expect(click).toHaveBeenCalledTimes(1);
});

it("ignores an import that resolves after reset", async () => {
  let resolve!: (module: typeof story) => void;
  const pending = new Promise<typeof story>((done) => {
    resolve = done;
  });
  const load = vi.fn(async () => story).mockReturnValueOnce(pending);
  const { runtime, container, send } = start(load);
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
  send(0, "sg:resetFixture", { nextGeneration: 1 });
  await runtime.whenStable();
  const button = container.querySelector("button");
  resolve({ ...story, Primary: { props: { label: "Late" } } });
  await pending;
  await runtime.whenStable();
  expect(container.querySelector("button")).toBe(button);
  expect(container.textContent).toBe("Count 0");
  expect(cleanup).not.toHaveBeenCalled();
});

it.each([
  [
    "import",
    async () => {
      throw new Error("Network failed");
    },
  ],
  ["unknown-fixture", async () => ({ default: story.default })],
  ["render", async () => ({ ...story, Primary: { props: { onClick() {} } } })],
] as const)("reports %s failures with the lookup key and no false ready", async (code, load) => {
  const { runtime } = start(load);
  await expect(runtime.whenStable()).rejects.toThrow();
  expect(runtime.getSnapshot()).toMatchObject({ ready: false, error: { code } });
  expect(runtime.getSnapshot().error?.message).toContain(key);
});

it("aborts fixture stability work and stops listening on disposal", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const load = vi.fn(async () => story);
  let active: AbortSignal | undefined;
  const runtime = createReactPreview({
    container,
    identity,
    loaders: { [key]: load },
    async whenStable(signal) {
      active = signal;
    },
  });
  runtimes.push(runtime);
  await runtime.whenStable();
  expect(active?.aborted).toBe(false);
  await runtime.dispose();
  expect(active?.aborted).toBe(true);
  const data = {
    ...runtime.getSnapshot().identity,
    v: 1,
    runtimeVersion: 1,
    sequence: 0,
    type: "sg:setTheme",
    theme: "dark",
  };
  window.dispatchEvent(
    new MessageEvent("message", { source: window.parent, origin: location.origin, data }),
  );
  expect(document.documentElement.dataset.theme).toBeUndefined();
  expect(container.childNodes).toHaveLength(0);
});

it("recovers when corrected props arrive while a failing first render is still loading", async () => {
  const load = vi.fn(async () => ({ ...story, Primary: { props: { label: "fail" } } }));
  const { runtime, send, container } = start(load);
  await Promise.resolve();
  send(0, "sg:updateProps", { props: { label: "Corrected" } });
  await vi.waitFor(() => expect(container.textContent).toBe("Corrected 0"));
  await runtime.whenStable();
  expect(runtime.getSnapshot()).toMatchObject({ ready: true, error: null });
});

it("rejects capture if an eager image cannot decode", async () => {
  const { runtime, container } = start(async () => ({
    ...story,
    Primary: {
      props: {},
      render: () => createElement("img", { src: "data:image/png;base64,AA==" }),
    },
  }));
  await vi.waitFor(() => expect(container.querySelector("img")).toBeTruthy());
  const image = container.querySelector("img")!;
  image.decode = vi.fn().mockRejectedValue(new Error("broken image"));
  await expect(runtime.whenStable()).rejects.toMatchObject({ code: "asset" });
  image.decode = vi.fn().mockResolvedValue(undefined);
  await runtime.whenStable();
  expect(image.decode).toHaveBeenCalledTimes(1);
});
