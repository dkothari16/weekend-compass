import { test, expect } from "@playwright/test";
async function openPlanner(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Planner", exact: true }).click();
  await page.getByRole("button", { name: "Quick plans & voting" }).click();
}

const filters = (page) => page.locator(".filters > summary");
test("field-level descriptions, input focus and live match counts", async ({
  page,
}) => {
  await openPlanner(page);
  await filters(page).click();
  await expect(page.getByText("3 itineraries found.")).toBeAttached();
  const minutes = page.getByRole("spinbutton", {
    name: "Available time (min)",
    exact: true,
  });
  await minutes.fill("");
  await minutes.press("Tab");
  await expect(minutes).toHaveAttribute("aria-invalid", "true");
  await expect(minutes).toHaveAccessibleDescription(/Enter a whole number/);
  await page.getByRole("button", { name: "View itineraries" }).click();
  await expect(minutes).toBeFocused();
  await minutes.fill("90");
  await page.getByRole("radio", { name: "Heritage" }).check();
  await expect(page.getByText("1 itinerary found.")).toBeAttached();
  for (let i = 0; i < 2; i++) {
    if (i > 0) await filters(page).click();
    await page.getByRole("button", { name: "View itineraries" }).click();
    await expect(page.locator("#results")).toBeFocused();
  }
});
test("saved variants, removal focus and return to planner", async ({
  page,
}) => {
  await openPlanner(page);
  const saves = page.locator(".bookmark");
  await saves.nth(0).click();
  await saves.nth(1).click();
  await page.getByRole("button", { name: /Saved plans/ }).click();
  await expect(
    page.getByRole("button", { name: /Saved plans/ }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#saved-heading")).toBeFocused();
  await expect(saves.first()).toHaveAccessibleName(/2 people · Walking/);
  await expect(page.getByText("Current estimates")).toHaveCount(2);
  await saves.first().click();
  await expect(saves.first()).toBeFocused();
  await saves.first().click();
  await expect(page.locator("#saved-heading")).toBeFocused();
  await page.getByRole("button", { name: "Explore itineraries" }).click();
  await expect(page.locator("#results")).toBeFocused();
});
test("two tabs keep both bookmarks and sync later removals", async ({
  context,
  page,
}) => {
  const other = await context.newPage();
  await Promise.all([openPlanner(page), openPlanner(other)]);
  await Promise.all([
    page.locator(".bookmark").nth(0).click(),
    other.locator(".bookmark").nth(1).click(),
  ]);
  for (const tab of [page, other])
    await expect(
      tab.getByRole("button", { name: /Saved plans 2/ }),
    ).toBeVisible();
  await other.locator(".bookmark").first().click();
  await expect(
    page.getByRole("button", { name: /Saved plans 1/ }),
  ).toBeVisible();
});
test("provider failure replaces the loading state", async ({ page }) => {
  await page.route("**/src/data/provider.ts", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: "export const serverProvider={},demoProvider={listPlaces:async()=>{throw Error('offline')}}",
    }),
  );
  await openPlanner(page);
  await expect(page.getByRole("alert")).toContainText(
    "Demo places could not be loaded",
  );
  await expect(page.getByText("Loading demo places…")).toHaveCount(0);
});
test("theme persists across reload when available and works in memory when storage is denied", async ({
  page,
}) => {
  await openPlanner(page);
  await page.getByRole("button", { name: "Dark mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Unavailable");
      },
    });
  });
  await page.reload();
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
for (const width of [320, 600, 940, 1280])
  test("open filters fit both themes at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPlanner(page);
    await filters(page).click();
    for (const theme of ["light", "dark"]) {
      if (theme === "dark")
        await page.getByRole("button", { name: "Dark mode" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await expect(page.locator(".card")).toHaveCount(3);
    }
  });

test("student shortcuts set group limits and surprise picks respect them", async ({
  page,
}) => {
  await openPlanner(page);
  await filters(page).click();
  await page.getByRole("button", { name: "Add one person" }).click();
  await page.getByRole("button", { name: "₹100 each" }).click();
  await expect(page.getByLabel("Group budget (₹)")).toHaveValue("300");
  await page.getByRole("button", { name: "1-hour break" }).click();
  await expect(page.getByLabel("Available time (min)")).toHaveValue("60");
  await page.getByRole("button", { name: "Free plans" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  const surprise = page.getByRole("button", { name: "Surprise me" });
  await surprise.click();
  await expect(page.getByRole("dialog", { name: "Saras Baug" })).toBeVisible();
  await expect(page.getByText("Pick another plan")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(surprise).toBeFocused();
});

test("reroll changes the outing, and denied clipboard access gives a manual copy", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await openPlanner(page);
  await page.getByRole("button", { name: "Surprise me" }).click();
  const title = page.getByRole("dialog").getByRole("heading", { level: 2 });
  const first = await title.innerText();
  await page.getByRole("button", { name: "Pick another plan" }).click();
  await expect(title).not.toHaveText(first);
  await page.getByRole("button", { name: "Copy plan" }).click();
  const message = page.getByRole("textbox", { name: /group chat/ });
  await expect(message).toHaveValue(/per person/);
  await expect(message).toHaveValue(/Demo estimates/);
  await expect(message).toBeFocused();
});

test("Discover shows a second trip photo and all café cards", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Discover", exact: true }).click();
  await page
    .getByRole("button", { name: "Open Malshej viewpoint day" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Next photo" }).click();
  await expect(
    dialog.getByRole("img", { name: "Malshej Ghat road" }),
  ).toHaveJSProperty("complete", true);
  await expect
    .poll(() =>
      dialog
        .locator("img")
        .first()
        .evaluate((img) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "Close itinerary" }).click();
  await page.getByRole("button", { name: /Café guide/ }).click();
  for (let i = 0; i < 6; i++) {
    await page.getByRole("button", { name: "Show more cafés" }).click();
  }
  await expect(page.locator("article img")).toHaveCount(42);
});
