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
