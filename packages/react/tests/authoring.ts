import { defineStory, type StoryVariant } from "../src/index.js";

function Button(_props: { label: string; tone?: "soft" | "bold"; onClick?: () => void }) {
  return null;
}

defineStory({
  title: "Components/Button",
  component: Button,
  controls: {
    label: { type: "text" },
    tone: { type: "select", options: ["soft", "bold"] },
    // @ts-expect-error A control must name a prop.
    color: { type: "color" },
  },
});
defineStory({
  title: "Components/Button",
  component: Button,
  controls: {
    // @ts-expect-error The typed select must use the actual union members.
    tone: { type: "select", options: ["missing"] },
    // @ts-expect-error Labels are strings.
    label: { type: "number" },
  },
});

export const Primary = { props: { label: "Hello" } } satisfies StoryVariant<typeof Button>;
// @ts-expect-error A label is required.
export const Missing = { props: {} } satisfies StoryVariant<typeof Button>;
// @ts-expect-error React event handlers belong in the fixture, never the JSON props.
export const Invalid = { props: { label: "Hello", onClick() {} } } satisfies StoryVariant<
  typeof Button
>;
