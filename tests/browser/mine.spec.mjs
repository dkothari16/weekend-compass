import { test, expect } from "@playwright/test";
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function start(page) {
  await page.goto("/");
  await button(page, "Discover").click();
  await button(page, "Open Camp on a small budget").click();
  await button(page, "Customise Plan").click();
}
test("edit, reorder, undo, remove, reset and reopen a personal plan", async ({
  page,
}) => {
  await start(page);
  await button(page, "Edit Marz-O-Rin").click();
  await page.getByLabel("Visit duration (min)").fill("45");
  await page.getByLabel("Travel to Kayani Bakery (min)").fill("20");
  const summary = page.getByLabel("Outing summary");
  await expect(summary).toContainText("13:25");
  await button(page, "Move Marz-O-Rin up").click();
  await expect(summary).toContainText("Travel missing");
  await button(page, "Undo").click();
  await button(page, "Remove Marz-O-Rin").click();
  await expect(summary).toContainText("Incomplete estimate");
  await button(page, "Undo").click();
  await button(page, "Reset").click();
  await expect(summary).toContainText("13:05");
  await button(page, "Undo").click();
  await button(page, "Save itinerary").click();
  await page.reload();
  await button(page, "Saved plans 1").click();
  await button(page, "Edit").click();
  await expect(summary).toContainText("13:25");
});
test("favourites coexist with personal plans, duplicate, rename and confirmed delete", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Discover").click();
  await button(page, "Save Old City tea trail").click();
  await button(page, "Open Camp on a small budget").click();
  await button(page, "Customise Plan").click();
  await button(page, "Save itinerary").click();
  await button(page, "Saved plans 2").click();
  await button(page, "Duplicate").click();
  page.once("dialog", (d) => d.accept("My Saturday"));
  await button(page, "Rename").first().click();
  await expect(page.getByText("My Saturday")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await button(page, "Delete").first().click();
  await expect(button(page, "Saved plans 2")).toBeVisible();
  await expect(button(page, "Remove Old City tea trail")).toBeVisible();
});
for (const width of [320, 390, 1024])
  test("personal editor fits both themes at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await start(page);
    await button(page, "Edit Fashion Street").click();
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await button(page, "Dark mode").click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(button(page, "Save itinerary")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });
