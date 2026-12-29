// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BRIDGE_SOURCE,
  installIframeReceiver,
  isBridgeMessage,
  onIframeReady,
  sendApplyCssVars,
  sendClearCssVars,
} from "../iframe-css-vars-bridge.js";

describe("isBridgeMessage", () => {
  it("rejects sparse payloads and accepts Unicode custom properties", () => {
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: new Array(1) })).toBe(false);
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "clear-css-vars", names: new Array(1) })).toBe(false);
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["color", "red"]] })).toBe(false);
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--色", "red"]] })).toBe(true);
  });
  it("accepts the three well-formed envelopes", () => {
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "ready" })).toBe(true);
    expect(
      isBridgeMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--a", "1px"]] }),
    ).toBe(true);
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [] })).toBe(true);
    expect(isBridgeMessage({ source: BRIDGE_SOURCE, type: "clear-css-vars", names: ["--a"] })).toBe(true);
  });

  it.each([
    ["null", null],
    ["a string", "apply-css-vars"],
    ["a number", 42],
    ["a foreign source", { source: "other-bridge", type: "ready" }],
    ["a missing source", { type: "ready" }],
    ["a non-string type", { source: BRIDGE_SOURCE, type: 1 }],
    ["an unknown type", { source: BRIDGE_SOURCE, type: "explode" }],
    ["apply without vars", { source: BRIDGE_SOURCE, type: "apply-css-vars" }],
    ["apply with non-array vars", { source: BRIDGE_SOURCE, type: "apply-css-vars", vars: "--a" }],
    ["apply with a one-element pair", { source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--a"]] }],
    ["apply with a non-string value", { source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--a", 1]] }],
    ["clear without names", { source: BRIDGE_SOURCE, type: "clear-css-vars" }],
    ["clear with a non-string name", { source: BRIDGE_SOURCE, type: "clear-css-vars", names: [null] }],
  ])("rejects %s", (_label, value) => {
    expect(isBridgeMessage(value)).toBe(false);
  });
});

function dispatchMessage(data: unknown, origin = window.location.origin, source: unknown = window.parent): void {
  window.dispatchEvent(new MessageEvent("message", { data, origin, source: source as Window | null }));
}

describe("installIframeReceiver", () => {
  let teardown: () => void;
  const root = () => document.documentElement;

  beforeEach(() => {
    root().removeAttribute("style");
    teardown = installIframeReceiver(window);
  });

  afterEach(() => teardown());

  it("applies and clears CSS vars on the document root", () => {
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--color-accent", "red"]] });
    expect(root().style.getPropertyValue("--color-accent")).toBe("red");

    dispatchMessage({ source: BRIDGE_SOURCE, type: "clear-css-vars", names: ["--color-accent"] });
    expect(root().style.getPropertyValue("--color-accent")).toBe("");
  });

  it.each([false, true])("supports zdtp mixed color-scheme/token apply and Reset batches (strict: %s)", (strict) => {
    teardown();
    const identity = { slug: "button", variant: "Default", sessionId: "s", documentId: "d", generation: 0 };
    teardown = installIframeReceiver(window, strict ? { identity: () => identity } : {});
    const fields = strict ? { identity, sequence: 0 } : {};
    dispatchMessage({ source: BRIDGE_SOURCE, ...fields, type: "apply-css-vars", vars: [["--radius-md", "20rem"], ["color-scheme", "light dark"]] });
    expect(root().style.getPropertyValue("--radius-md")).toBe("20rem");
    expect(root().style.getPropertyValue("color-scheme")).toBe("light dark");
    dispatchMessage({ source: BRIDGE_SOURCE, ...fields, ...(strict ? { sequence: 1 } : {}), type: "clear-css-vars", names: ["color-scheme", "--radius-md"] });
    expect(root().style.getPropertyValue("--radius-md")).toBe("");
    expect(root().style.getPropertyValue("color-scheme")).toBe("");
  });

  it("ignores cross-origin, foreign and malformed messages", () => {
    dispatchMessage(
      { source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--x", "1"]] },
      "https://evil.example",
    );
    dispatchMessage({ source: "other", type: "apply-css-vars", vars: [["--x", "2"]] });
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--x", "sibling"]] }, window.location.origin, {});
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--x", "null"]] }, window.location.origin, null);
    expect(() =>
      dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: 7 }),
    ).not.toThrow();
    expect(root().style.getPropertyValue("--x")).toBe("");
  });

  it("stops listening after teardown", () => {
    teardown();
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--y", "3"]] });
    expect(root().style.getPropertyValue("--y")).toBe("");
    teardown = () => {};
  });
});

describe("strict token identity and direction", () => {
  it("rejects stale identity and reverse-direction high sequence without poisoning later apply", () => {
    const identity = { slug: "button", variant: "Default", sessionId: "s", documentId: "d", generation: 0 };
    const off = installIframeReceiver(window, { identity: () => identity });
    const base = { source: BRIDGE_SOURCE, identity, sequence: 100 };
    dispatchMessage({ ...base, type: "ready" });
    dispatchMessage({ ...base, type: "apply-css-vars", vars: new Array(1) });
    dispatchMessage({ ...base, identity: { ...identity, documentId: "old" }, type: "apply-css-vars", vars: [["--strict", "old"]] });
    dispatchMessage({ ...base, sequence: 0, type: "apply-css-vars", vars: [["--strict", "valid"]] });
    expect(document.documentElement.style.getPropertyValue("--strict")).toBe("valid");
    dispatchMessage({ ...base, sequence: 0, type: "clear-css-vars", names: ["--strict"] });
    expect(document.documentElement.style.getPropertyValue("--strict")).toBe("valid");
    off();
    expect(document.documentElement.style.getPropertyValue("--strict")).toBe("");
  });
});

describe("onIframeReady", () => {
  it("never treats a null expected window as a wildcard", () => {
    const callback = vi.fn();
    const off = onIframeReady(null, callback);
    dispatchMessage({ source: BRIDGE_SOURCE, type: "ready" });
    expect(callback).not.toHaveBeenCalled();
    off();
  });
  it("fires only for a same-origin ready envelope from the expected window", () => {
    const expected = {} as Window;
    const callback = vi.fn();
    const off = onIframeReady(expected, callback);

    dispatchMessage({ source: BRIDGE_SOURCE, type: "ready" }, window.location.origin, {});
    dispatchMessage({ source: BRIDGE_SOURCE, type: "ready" }, "https://evil.example", expected);
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [] }, window.location.origin, expected);
    expect(callback).not.toHaveBeenCalled();

    dispatchMessage({ source: BRIDGE_SOURCE, type: "ready" }, window.location.origin, expected);
    expect(callback).toHaveBeenCalledTimes(1);
    off();
  });
});

describe("senders", () => {
  it("post the envelope to the iframe window, and no-op without one", () => {
    const postMessage = vi.fn();
    const iframe = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;

    sendApplyCssVars(iframe, [["--a", "1"]]);
    sendClearCssVars(iframe, ["--a"]);
    expect(postMessage.mock.calls).toEqual([
      [{ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--a", "1"]] }, window.location.origin],
      [{ source: BRIDGE_SOURCE, type: "clear-css-vars", names: ["--a"] }, window.location.origin],
    ]);

    expect(() => sendApplyCssVars(null, [["--a", "1"]])).not.toThrow();
    expect(() => sendClearCssVars({ contentWindow: null } as HTMLIFrameElement, ["--a"])).not.toThrow();
  });
});

it("guards mixed serialized writes and clears in a scoped preview", () => {
  const root = document.documentElement;
  const row = {
    cssVar: "--sample", value: "1px", selector: ":root", parentSelectors: [], atRules: [],
    layer: null, important: false, source: { file: "ui.css", line: 1, column: 1 },
    category: "spacing" as const, order: 0, group: "layout", readonly: false,
  };
  const stop = installIframeReceiver(window, { variants: [
    row, { ...row, selector: ".small" }, { ...row, cssVar: "--safe" }, { ...row, cssVar: "--locked", readonly: true },
  ] });
  try {
    root.style.setProperty("--sample", "1px");
    dispatchMessage({
      source: BRIDGE_SOURCE, type: "apply-css-vars",
      vars: [["--sample", "3px"], ["--safe", "4px"], ["--locked", "5px"], ["--missing", "6px"]],
    });
    expect(root.style.getPropertyValue("--sample")).toBe("1px");
    expect(root.style.getPropertyValue("--locked")).toBe("");
    expect(root.style.getPropertyValue("--missing")).toBe("");
    expect(root.style.getPropertyValue("--safe")).toBe("4px");
    dispatchMessage({ source: BRIDGE_SOURCE, type: "clear-css-vars", names: ["--sample", "--safe"] });
    expect(root.style.getPropertyValue("--sample")).toBe("1px");
    expect(root.style.getPropertyValue("--safe")).toBe("");
  } finally {
    stop();
    root.style.removeProperty("--sample");
  }
});

it.each([false, true])("applies host tab restrictions to direct writes and clears (scoped=%s)", scoped => {
  const root = document.documentElement;
  const row = {
    cssVar: "--tab", value: "1px", selector: ":root", parentSelectors: [], atRules: [],
    layer: null, important: false, source: { file: "ui.css", line: 1, column: 1 },
    category: "spacing" as const, order: 0, group: "layout", readonly: false,
  };
  const stop = installIframeReceiver(window, {
    tabs: [{ tiers: [{ items: [{ cssVar: "--tab", readonly: true }] }] }],
    variants: scoped ? [row, { ...row, cssVar: "--ok" }] : undefined,
  });
  try {
    root.style.setProperty("--tab", "1px");
    dispatchMessage({ source: BRIDGE_SOURCE, type: "apply-css-vars", vars: [["--tab", "2px"], ["--ok", "3px"]] });
    expect(root.style.getPropertyValue("--tab")).toBe("1px");
    expect(root.style.getPropertyValue("--ok")).toBe("3px");
    dispatchMessage({ source: BRIDGE_SOURCE, type: "clear-css-vars", names: ["--tab", "--ok"] });
    expect(root.style.getPropertyValue("--tab")).toBe("1px");
    expect(root.style.getPropertyValue("--ok")).toBe("");
  } finally {
    stop();
    root.style.removeProperty("--tab");
  }
});
