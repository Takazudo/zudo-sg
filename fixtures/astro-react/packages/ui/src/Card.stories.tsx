import { defineStory, type StoryVariant } from "@takazudo/zudo-sg-react";
import { Card } from "./Card";

export default defineStory({
  title: "Components/Card",
  slug: "card",
  component: Card,
  controls: {
    title: { type: "text" },
    description: { type: "text" },
  },
});

export const Primary = {
  props: { title: "Field notes", description: "A morning in the mountains." },
} satisfies StoryVariant<typeof Card>;
