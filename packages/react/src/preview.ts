import { Component, createElement, type ComponentType, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  isSerializableProps,
  type ExternalFixtureIdentity,
  type SerializableProps,
} from "@takazudo/zudo-sg/preview/external-runtime";
import {
  createExternalPreviewRuntime,
  ExternalPreviewError,
  type ExternalPreviewRuntime,
} from "@takazudo/zudo-sg/preview/runtime";
import { externalCatalogKey } from "@takazudo/zudo-sg/registry/external-catalog";
import type { StoryWrapperProps } from "./story.js";

export interface ReactPreviewOptions {
  container: HTMLElement;
  /** Keys are externalCatalogKey(slug, variant). Each import returns the complete story module. */
  loaders: Readonly<Record<string, () => Promise<Record<string, unknown>>>>;
  identity?: ExternalFixtureIdentity;
  /** Optional additional barrier for editors, data loading or other async work before capture. */
  whenStable?: (signal: AbortSignal) => Promise<void>;
}

interface BoundaryProps {
  children: ReactNode;
  onFailure: (error: unknown) => void;
}

class Boundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onFailure(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function diagnostic(error: unknown): string {
  return error instanceof Error ? error.message || error.name : String(error);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createReactPreview(options: ReactPreviewOptions): ExternalPreviewRuntime {
  const { container, loaders } = options;
  const doc = container.ownerDocument;
  const target = doc.defaultView;
  if (!target) throw new Error("The React preview needs a live document");
  let refreshTheme: (() => void) | undefined;

  return createExternalPreviewRuntime({
    target,
    identity: options.identity,
    fullReset: true,
    onTheme: () => refreshTheme?.(),
    async mount({ identity, props, signal, reportError }) {
      const key = externalCatalogKey(identity.slug, identity.variant);
      const load = loaders[key];
      if (!load)
        throw new ExternalPreviewError("unknown-fixture", `No React story registered for ${key}`);
      let module: Record<string, unknown>;
      try {
        module = await load();
      } catch (error) {
        throw new ExternalPreviewError(
          "import",
          `Cannot import React story ${key}: ${diagnostic(error)}`,
        );
      }
      signal.throwIfAborted();
      const meta = module.default;
      const variant = module[identity.variant];
      if (
        !isRecord(meta) ||
        !meta.component ||
        !Object.hasOwn(module, identity.variant) ||
        !isRecord(variant)
      ) {
        throw new ExternalPreviewError(
          "unknown-fixture",
          `Expected a default component and named variant for ${key}`,
        );
      }
      if (meta.slug !== undefined && meta.slug !== identity.slug) {
        throw new ExternalPreviewError(
          "unknown-fixture",
          `Story slug does not match loader ${key}`,
        );
      }

      if (!isSerializableProps(variant.props)) {
        throw new ExternalPreviewError(
          "render",
          `Use JSON props for ${key}. Put callbacks and JSX in a React fixture.`,
        );
      }
      const defaults = variant.props;
      const Fixture = (variant.render ?? meta.component) as ComponentType<SerializableProps>;
      const Wrapper = meta.wrapper as ComponentType<StoryWrapperProps> | undefined;
      let current = props;
      let revision = 0;
      let mounting = true;
      let mountFailure: Error | undefined;

      function onFailure(error: unknown) {
        // Reject failed mounts so the controller can retry newer props received during import.
        if (mounting) {
          mountFailure = new Error(diagnostic(error));
          return;
        }
        // Replace a failed boundary on the next update, preserving healthy hook state.
        revision++;
        reportError({
          code: "render",
          message: `React story ${key}: ${diagnostic(error)}`,
          recoverable: true,
        });
      }

      const root = createRoot(container, {
        onCaughtError() {
          // The boundary reports through external-v1 instead of logging render errors twice.
        },
        onUncaughtError: onFailure,
      });
      function render(overrides: SerializableProps) {
        current = overrides;
        const theme = doc.documentElement.dataset.theme === "dark" ? "dark" : "light";
        const child = createElement(Fixture, { ...defaults, ...overrides });
        const children = Wrapper ? createElement(Wrapper, { theme, children: child }) : child;
        flushSync(() =>
          root.render(createElement(Boundary, { key: revision, onFailure, children })),
        );
      }
      try {
        render(props);
        mounting = false;
        if (mountFailure) throw mountFailure;
      } catch (error) {
        root.unmount();
        throw new ExternalPreviewError(
          "render",
          `Cannot mount React story ${key}: ${diagnostic(error)}`,
        );
      }
      if (Wrapper) refreshTheme = () => render(current);
      return {
        update: render,
        dispose() {
          refreshTheme = undefined;
          root.unmount();
        },
        async whenStable() {
          await options.whenStable?.(signal);
          signal.throwIfAborted();
          const images = Array.from(container.querySelectorAll("img")).filter(
            (image) => image.loading !== "lazy" && (image.currentSrc || image.src || image.srcset),
          );
          try {
            await Promise.all([doc.fonts?.ready, ...images.map((image) => image.decode())]);
          } catch (error) {
            signal.throwIfAborted();
            throw new ExternalPreviewError(
              "asset",
              `Cannot capture React story ${key}: ${diagnostic(error)}`,
            );
          }
          signal.throwIfAborted();
        },
      };
    },
  });
}
