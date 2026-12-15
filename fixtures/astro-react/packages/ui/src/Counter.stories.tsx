import { defineStory, type StoryVariant } from "@takazudo/zudo-sg-react";
import { Counter } from "./Counter";

export default defineStory({
  title: "Components/Counter",
  slug: "counter",
  component: Counter,
  controls: {
    label: { type: "text" },
    initial: { type: "number", ui: "input" },
  },
});

export const Primary = {
  props: { label: "Count", initial: 0 },
} satisfies StoryVariant<typeof Counter>;
