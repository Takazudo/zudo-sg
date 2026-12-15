import { defineStory, type StoryVariant } from "@takazudo/zudo-sg-react";
import { TextField } from "./TextField";

export default defineStory({
  title: "Components/TextField",
  slug: "text-field",
  component: TextField,
  controls: {
    label: { type: "text" },
  },
});

export const Primary = {
  props: { label: "Email" },
} satisfies StoryVariant<typeof TextField>;
