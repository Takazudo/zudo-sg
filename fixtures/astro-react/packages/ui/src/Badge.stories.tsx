import { defineStory, type StoryVariant } from "@takazudo/zudo-sg-react";
import { Badge, ThemeProvider } from "./Badge";

export default defineStory({
  title: "Components/Badge",
  slug: "badge",
  component: Badge,
  wrapper: ThemeProvider,
  controls: {
    label: { type: "text" },
  },
});

export const Primary = {
  props: { label: "Member" },
} satisfies StoryVariant<typeof Badge>;
