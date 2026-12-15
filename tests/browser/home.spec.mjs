import { test, expect } from "@playwright/test";
const button = (page, name) => page.getByRole("button", { name, exact: true });
for (const width of [320, 375, 390, 430, 768, 1024, 1440])
  test("Home, itinerary and Discover fit " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Your weekend, sorted." }),
    ).toBeVisible();
    const fit = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await fit();
    await button(page, "Open FC Road treasure hunt").click();
    await expect(button(page, "Customise Plan")).toBeVisible();
    expect(
      await page
        .getByRole("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await button(page, "Nature").click();
    await expect(button(page, "Outdoors")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await fit();
    await button(page, "Reset filters").click();
    await expect(page.getByText(/22 plans/)).toBeVisible();
  });
test("Home search passes the inputs to Planner and favourites survive refresh", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Save FC Road treasure hunt").click();
  await page.reload();
  await expect(button(page, "Remove FC Road treasure hunt")).toBeVisible();
  await page.getByLabel("Group size", { exact: true }).fill("3");
  await page.getByLabel("Total budget in INR").fill("500");
  await button(page, "Search").click();
  await expect(page.getByLabel("Group budget (₹)")).toHaveValue("500");
  await button(page, "Quick plans & voting").click();
  const summary = page.locator(".filters summary");
  await expect(summary).toContainText("₹500");
  await expect(summary).toContainText("3 people");
  await expect(summary).toContainText("5 hr");
});
