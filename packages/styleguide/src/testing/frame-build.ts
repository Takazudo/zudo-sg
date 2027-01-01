import { isBuildId } from "./index.js";

// Evaluated in the current child document by Playwright.
export function readFrameBuild(el: Element) {
  return {
    url: el.ownerDocument.URL,
    previewBuild: el.getAttribute("data-sg-preview-build") ?? undefined,
    runtimeBuild: el.getAttribute("data-sg-runtime-build") ?? undefined,
  };
}

// A same-origin document can still be from an old deployment. Only trust
// stamps produced by the document and its own running bundle, never a value
// echoed from the embedding page, URL, or ready request.
export function checkFrameBuild(
  runtime: "native" | "external-v1",
  buildId: string,
  externalBuildId: string | null,
  frame: { previewBuild?: string; runtimeBuild?: string },
): void {
  const expected = runtime === "native" ? buildId : externalBuildId;
  if (!isBuildId(expected) || frame.previewBuild !== expected || frame.runtimeBuild !== expected) {
    throw new Error(`Missing or mismatched ${runtime} preview build identity`);
  }
}
