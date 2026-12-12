import { expect, type Page } from "@playwright/test";

export type AppearanceTheme = "light" | "dark";

/** Choose an explicit site appearance through zudo-doc's header Appearance dialog. */
export async function setAppearanceTheme(
  page: Page,
  theme: AppearanceTheme,
): Promise<void> {
  const label = theme === "light" ? "Light" : "Dark";
  const trigger = page
    .getByRole("banner")
    .getByRole("button", { name: /^Appearance:/ });

  await expect(trigger).toBeVisible();
  await expect(trigger).toBeEnabled();

  if ((await trigger.getAttribute("aria-label")) !== `Appearance: ${label}`) {
    await trigger.click();
    // zudo-doc 17 opens a modal <dialog> with a scheme radiogroup; picking a
    // radio applies the scheme but leaves the dialog open, so close it to
    // release the page from the modal before the caller continues.
    const dialog = page.getByRole("dialog", {
      name: "Appearance",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    const choice = dialog
      .getByRole("radiogroup", { name: "Color scheme" })
      .getByRole("radio", { name: label, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-checked", "true");
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  await expect(trigger).toHaveAttribute("aria-label", `Appearance: ${label}`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}
