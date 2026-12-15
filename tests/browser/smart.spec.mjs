import { test, expect } from "@playwright/test";
test("find Camp and suggest a café", async ({ page }) => {
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Search").click();
  await page.getByRole("combobox", { name: "Start area" }).fill("Camp");
  await button("Food").click();
  await button("Edit Camp on a small budget").click();
  await button("Café break").click();
  await page.getByRole("textbox", { name: "Search stops" }).fill("Yezdan");
  await expect(
    page.getByRole("button", { name: /Add Café Yezdan/ }),
  ).toBeVisible();
});
