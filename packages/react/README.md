# @takazudo/zudo-sg-react

Author React stories and mount them in a same-origin zudo-sg preview. The adapter runs in the preview document. It uses the engine's existing `external-v1` controller and the preview project's React 19 and ReactDOM 19 peers. Keep it out of the website entry point.

Until the adapter is published, install the locally packed tarball in the catalog and where stories are type-checked. Install `@takazudo/zudo-sg` alongside it. The adapter does not require Vite+.

## Write a story

Put `Button.stories.tsx` next to `Button.tsx`.

```tsx
import { defineStory, type StoryVariant } from "@takazudo/zudo-sg-react";
import { Button } from "./Button";

export default defineStory({
  title: "Components/Button",
  slug: "button",
  component: Button,
  controls: {
    label: { type: "text" },
    disabled: { type: "boolean" },
  },
});

export const Primary = {
  props: { label: "Contact us", disabled: false },
} satisfies StoryVariant<typeof Button>;

export const Disabled = {
  props: { label: "Contact us", disabled: true },
} satisfies StoryVariant<typeof Button>;
```

The Vite integration reads inline literals without importing components. Each variant needs a JSON `props` object, even when empty. Include an initial value for each control. Types include `text`, `color`, `boolean`, `number` and `select` with string `options`. An explicit `slug` keeps links stable when the title changes. The named export identifies the variant. Set `name` to change its display label.

For providers, set `wrapper` on the default definition to a component accepting `StoryWrapperProps` (`children` and `theme`). The controller also updates `document.documentElement.dataset.theme`. For callbacks, hooks or JSX, use a React fixture component accepting JSON inputs. A variant's optional `render` component replaces the default component and receives the same props. Keep callbacks and providers inside the preview bundle.

## Use an existing preview document

The Vite integration generates this wiring. For a custom bundler, configure `externalPreview: { url: "/frame/", runtime: "external-v1" }` in the catalog and mount in the frame entry.

```ts
import { externalCatalogKey } from "@takazudo/zudo-sg/registry/external-catalog";
import { createReactPreview } from "@takazudo/zudo-sg-react";

const runtime = createReactPreview({
  container: document.getElementById("root")!,
  loaders: {
    [externalCatalogKey("button", "Primary")]: () => import("./Button.stories"),
    [externalCatalogKey("button", "Disabled")]: () => import("./Button.stories"),
  },
});
```

Use the same tuple key for source and capture metadata. Await `runtime.whenStable()` before capture. Pass an optional asynchronous `whenStable(signal)` to wait for a fixture such as an editor, respecting the abort signal. The adapter waits for document fonts and eager images in the root. Use the extra barrier for lazy images or portals. Controls replace previous overrides while keeping hook state. A full reset unmounts the React tree and starts a new generation with the current controls. Call `await runtime.dispose()` before replacing the entry in a long-lived document. Normal page exit is handled by the controller.
