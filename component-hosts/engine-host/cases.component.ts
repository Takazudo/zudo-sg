import { expect } from "@playwright/test";
import { createSgTest } from "@takazudo/zudo-sg/testing/playwright";

const sgTest = createSgTest({ componentsSlug: "/examples/[slug]" });

sgTest("counter-click", async ({ story }) => {
  const button = story.frame.getByRole("button");
  await expect(button).toHaveText("count: 3");
  await button.click();
  await expect(button).toHaveText("count: 4");
});

sgTest("counter-fresh", async ({ story }) => {
  await expect(story.frame.getByRole("button")).toHaveText("count: 3");
});
