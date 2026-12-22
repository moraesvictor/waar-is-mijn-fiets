import { locales } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { stolenMessages } from "../../web/src/i18n/stolenText.ts";
import { neighbourhoodPath } from "../../web/src/neighbourhoodRoute.ts";
import { routePath } from "../../web/src/router.ts";
import { neighbourhoods } from "../src/site.ts";
import { expect, expectAccessible, mapReady, test } from "../src/test.ts";

for (const locale of locales) {
  const t = messages[locale];

  test.describe(`accessibility in ${locale}`, () => {
    test.afterEach(async ({ page }) => {
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });

    test("home", async ({ page }) => {
      await page.goto(routePath(locale, "home"));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("main").getByText(/12[.,]000/)).toBeVisible();
      await expectAccessible(page);
    });

    test("map, with and without a neighbourhood open", async ({ page }) => {
      await page.goto(routePath(locale, "map"));
      const map = await mapReady(page, locale);
      await expectAccessible(page);
      await map.press("Enter");
      await map.press("Enter");
      await expect(page.getByRole("link", { name: t.panelDetails })).toBeVisible();
      await expectAccessible(page);
    });

    test("ranking", async ({ page }) => {
      await page.goto(routePath(locale, "ranking"));
      await expect(page.getByRole("table").getByRole("link")).toHaveCount(3);
      await expectAccessible(page);
    });

    test("neighbourhood", async ({ page }) => {
      await page.goto(neighbourhoodPath(locale, neighbourhoods.west.code));
      await expect(page.getByRole("heading", { level: 1, name: neighbourhoods.west.name })).toBeVisible();
      await expect(page.getByText(t.chartLoading)).toHaveCount(0);
      await expectAccessible(page);
    });

    test("about", async ({ page }) => {
      await page.goto(routePath(locale, "about"));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(t.pages.aboutUpdatedLoading)).toHaveCount(0);
      await expectAccessible(page);
    });

    test("stolen bike guide", async ({ page }) => {
      await page.goto(routePath(locale, "stolen"));
      await expect(page.getByRole("heading", { level: 1, name: stolenMessages[locale].heading })).toBeVisible();
      await expectAccessible(page);
    });

    test("table with the figures of the map", async ({ page }) => {
      await page.goto(routePath(locale, "map"));
      await page.getByText(t.tableToggle).click();
      const region = page.getByRole("region", { name: t.tableCaption });
      await expect(region).toBeVisible();
      await region.focus();
      await expect(region).toBeFocused();
      await expectAccessible(page);
    });

    test("data failure", async ({ page }) => {
      await page.route("**/data/*.json", (route) => route.fulfill({ status: 503 }));
      await page.goto(routePath(locale, "ranking"));
      await expect(page.getByRole("alert")).toBeVisible();
      await expectAccessible(page);
    });
  });
}
