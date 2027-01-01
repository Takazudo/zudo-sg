import { expect } from "@playwright/test";
import { sgTest } from "@takazudo/zudo-sg/testing/playwright";

sgTest("input-typing", async ({ story }) => {
  const input = story.frame.getByRole("textbox");
  await input.fill("hello");
  await expect(input).toHaveValue("hello");
  await story.reset();
  await expect(input).toHaveValue("");
});

sgTest("input-disabled", async ({ story }) => {
  await story.controls.set("Disabled", true);
  await expect(story.frame.getByRole("textbox")).toBeDisabled();
});

sgTest("input-required", async ({ story }) => {
  const input = story.frame.getByRole("textbox");
  await expect(input).not.toHaveAttribute("required");
  await story.controls.set("Required", true);
  await expect(input).toHaveAttribute("required");
  await expect(input).toHaveJSProperty("willValidate", true);
  expect(await input.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
});

sgTest("input-required-email", async ({ story }) => {
  const input = story.frame.getByRole("textbox");
  await story.controls.set("Type", "email");
  await expect(input).toHaveAttribute("type", "email");
  await input.fill("invalid");
  expect(await input.evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);
});

sgTest("cta-isolation", async ({ story, page }) => {
  const pair = page.locator('iframe[data-sg-variant="Pair"]');
  await pair.scrollIntoViewIfNeeded();
  const sibling = pair.contentFrame().getByRole("link", { name: /Browse products/ });
  await expect(sibling).toBeVisible();
  await story.controls.set("Label", "Shop");
  await expect(story.frame.getByRole("link")).toContainText("Shop");
  await expect(sibling).toBeVisible();
});

sgTest("cta-pair", async ({ story }) => {
  await expect(story.frame.getByRole("link", { name: /Company info/ })).toHaveAttribute("href", "/company");
  await expect(story.frame.getByRole("link", { name: /Browse products/ })).toHaveAttribute("href", "/products");
});
