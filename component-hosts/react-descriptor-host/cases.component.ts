import { expect } from "@playwright/test";
import { sgTest } from "@takazudo/zudo-sg/testing/playwright";

sgTest("react-state", async ({ story }) => {
  const counter = story.frame.locator("[data-counter]");
  await expect(counter).toHaveText("Count: 0");
  await counter.click();
  await expect(counter).toHaveText("Count: 1");
  await story.controls.set("Label", "Edited");
  await expect(story.frame.locator("[data-fixture-label]")).toHaveText("Edited");
  await expect(counter).toHaveText("Count: 1");
  const trigger = story.frame.getByRole("button", { name: "Open portal" });
  await trigger.click();
  const close = story.frame.getByRole("dialog").getByRole("button", { name: "Close portal" });
  await expect(close).toBeFocused();
  await close.click();
  await expect(trigger).toBeFocused();
  await story.reset();
  await expect(counter).toHaveText("Count: 0");
});

sgTest("react-recovery", async ({ story, page }) => {
  const frame = page.locator('iframe[data-sg-variant="Alternate"]');
  await story.controls.set("Failure", "render");
  await expect(frame).toHaveAttribute("data-sg-state", "error");
  await expect(page.getByText(/Preview failed:/)).toBeVisible();
  await story.controls.set("Failure", "none");
  await expect(frame).toHaveAttribute("data-sg-state", "ready");
  await expect(story.frame.locator("[data-counter]")).toHaveText("Count: 0");
});
