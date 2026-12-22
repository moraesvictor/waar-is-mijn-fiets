import { dataPaths, type NeighbourhoodsResponse } from "@fiets/core";
import type { Page } from "@playwright/test";
import { locales } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { searchMessages } from "../../web/src/i18n/searchText.ts";
import { neighbourhoodPath } from "../../web/src/neighbourhoodRoute.ts";
import { routePath } from "../../web/src/router.ts";
import { neighbourhoods } from "../src/site.ts";
import { expect, mapReady, test, visiblePart } from "../src/test.ts";

const { west } = neighbourhoods;
const zoomed = { width: 320, height: 256 };

async function manyNeighbourhoods(page: Page) {
  await page.route(`**${dataPaths.neighbourhoods}`, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as NeighbourhoodsResponse;
    const [first] = body.neighbourhoods;
    if (!first) throw new Error("the fixture has no neighbourhoods");
    const copies = Array.from({ length: 40 }, (_, index) => ({ ...first, code: `BU0363ZZ${String(index).padStart(2, "0")}`, name: `Teststraatbuurt-Noord ${index}` }));
    await route.fulfill({ response, json: { ...body, neighbourhoods: [...body.neighbourhoods, ...copies] } });
  });
}

const focusedPart = (page: Page) => visiblePart(page.locator(":focus"));

for (const locale of locales) {
  const t = messages[locale];

  test.describe(`focus in ${locale}`, () => {
    for (const size of [null, zoomed]) {
      test(`the ranking never hides the focus under its headings${size ? " at 400% zoom" : ""}`, async ({ page }) => {
        if (size) await page.setViewportSize(size);
        await manyNeighbourhoods(page);
        await page.goto(routePath(locale, "ranking"));
        const table = page.getByRole("table");
        await table.getByRole("link").last().focus();
        for (let presses = 0; presses < 42; presses++) {
          await page.keyboard.press("Shift+Tab");
          expect(await focusedPart(page), await page.locator(":focus").innerText()).toBeGreaterThan(0.6);
        }
        const labels = [t.pages.rankingDistrict, t.pages.rankingLastColumn, t.pages.rankingPreviousColumn, t.pages.rankingChange, t.pages.rankingRate, t.pages.rankingResidents];
        for (const [key, order] of [
          ["Shift+Tab", [...labels].reverse()],
          ["Tab", labels.slice(1)],
        ] as const) {
          for (const label of order) {
            await page.keyboard.press(key);
            await expect(table.getByRole("button", { name: label, exact: true })).toBeFocused();
            expect(await focusedPart(page), `${key} to ${label}`).toBeGreaterThan(0.3);
          }
        }
      });
    }

    test("the ranking keeps room for the figures next to the names at 400% zoom", async ({ page }) => {
      await page.setViewportSize(zoomed);
      await page.goto(routePath(locale, "ranking"));
      const name = page.getByRole("rowheader").first();
      const scroller = page.locator(".ranking-scroll");
      await scroller.evaluate((element) => (element.scrollLeft = 300));
      const [cell, area] = [await name.boundingBox(), await scroller.boundingBox()];
      if (!cell || !area) throw new Error("the ranking has no size");
      expect(area.x + area.width - (cell.x + cell.width)).toBeGreaterThan(area.width / 2);
    });

    test("an open neighbourhood does not hide the focused map buttons at 400% zoom", async ({ page }) => {
      await page.setViewportSize(zoomed);
      await page.goto(routePath(locale, "map"));
      const map = await mapReady(page, locale);
      await map.press("ArrowLeft");
      await map.press("Enter");
      await expect(page.getByRole("region", { name: west.name })).toBeVisible();
      for (const name of [t.zoomIn, t.zoomOut]) {
        const button = page.getByRole("button", { name });
        await expect(async () => {
          await page.keyboard.press("Tab");
          await expect(button).toBeFocused({ timeout: 50 });
        }).toPass();
        await expect.poll(() => visiblePart(button), { message: name }).toBeGreaterThan(0.95);
      }
    });

    test("opening a neighbourhood on the map is announced", async ({ page }) => {
      await page.goto(routePath(locale, "map"));
      const map = await mapReady(page, locale);
      await map.press("ArrowLeft");
      await map.press("Enter");
      await expect(page.getByRole("status").filter({ hasText: t.mapOpened.replace("{place}", "").trim().slice(2) })).toContainText(west.name);
      await expect(map.locator("canvas")).toHaveAttribute("aria-label", t.mapCanvas);
    });

    for (const [name, path, file] of [
      ["map", routePath(locale, "map"), dataPaths.map],
      ["ranking", routePath(locale, "ranking"), dataPaths.neighbourhoods],
      ["neighbourhood", neighbourhoodPath(locale, west.code), dataPaths.series(west.code)],
      ["about", routePath(locale, "about"), dataPaths.summary],
    ] as const) {
      test(`trying again on the ${name} page moves the focus to its heading`, async ({ page }) => {
        await page.route(`**${file}`, (route) => route.abort());
        await page.goto(path);
        const retry = page.getByRole("alert").getByRole("button", { name: t.retry });
        await retry.focus();
        await page.unroute(`**${file}`);
        await retry.press("Enter");
        await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
        await expect(page.getByRole("alert")).toHaveCount(0);
      });
    }

    test("forced colours keep the legend and the focus visible", async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      const colours = await page.locator(".legend-swatch").evaluateAll((swatches) => swatches.map((swatch) => getComputedStyle(swatch).backgroundColor));
      expect(new Set(colours).size).toBe(colours.length);
      expect(colours.length).toBeGreaterThan(1);
      const outline = (selector: string) => page.locator(selector).evaluate((element) => getComputedStyle(element).outlineStyle);
      await page.getByRole("combobox", { name: searchMessages[locale].searchLabel }).focus();
      expect(await outline(".search-box")).toBe("solid");
      await page.keyboard.press("Tab");
      await expect(page.getByRole("radio").first()).toBeFocused();
      expect(await outline(".chip:has(:focus)")).toBe("solid");
    });
  });
}

test("forced colours keep the chart on its own background", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  await page.goto(neighbourhoodPath("en", west.code));
  await expect(page.locator(".trend-chart")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("Dutch phrases on the English page are marked as Dutch", async ({ page }) => {
  await page.goto(routePath("en", "about"));
  await expect(page.locator('main [lang="nl"]')).toHaveText([/^1\.2\.3 Diefstal/, /^Geregistreerde misdrijven/, /^Diefstal van/]);
});
