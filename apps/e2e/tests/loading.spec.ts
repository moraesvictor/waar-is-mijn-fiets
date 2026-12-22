import { dataPaths } from "@fiets/core";
import { locales } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { neighbourhoodPath } from "../../web/src/neighbourhoodRoute.ts";
import { routePath } from "../../web/src/router.ts";
import { neighbourhoods } from "../src/site.ts";
import { expect, mapReady, test } from "../src/test.ts";

const MAP_FILES = /\/assets\/(NeighbourhoodMap|maplibre)[^/]*$/;
const { west } = neighbourhoods;

for (const locale of locales) {
  const t = messages[locale];

  test.describe(`loading in ${locale}`, () => {
    test("only the map page downloads the map library", async ({ page }) => {
      const files: string[] = [];
      page.on("request", (request) => {
        if (MAP_FILES.test(new URL(request.url()).pathname)) files.push(request.url());
      });
      for (const path of [routePath(locale, "home"), routePath(locale, "ranking"), routePath(locale, "about"), routePath(locale, "stolen"), neighbourhoodPath(locale, west.code)]) {
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(files, path).toEqual([]);
      }
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      expect(files.length).toBeGreaterThan(0);
    });

    test("the map library does not wait for the data", async ({ page }) => {
      const library = page.waitForRequest((request) => MAP_FILES.test(new URL(request.url()).pathname));
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route("**/data/**", async (route) => {
        await held;
        await route.continue();
      });
      await page.goto(routePath(locale, "map"));
      await library;
      release();
      await mapReady(page, locale);
    });

    for (const [name, path] of [
      ["ranking", routePath(locale, "ranking")],
      ["neighbourhood", neighbourhoodPath(locale, west.code)],
    ] as const) {
      test(`the footer of the ${name} stays below the screen while the data loads`, async ({ page }) => {
        let release = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route(`**${dataPaths.neighbourhoods}`, async (route) => {
          await held;
          await route.continue();
        });
        await page.goto(path);
        await expect(page.locator(".state-page-loading")).toBeVisible();
        await expect(page.getByRole("contentinfo")).not.toBeInViewport();
        release();
        await expect(page.locator(".state-page-loading")).toHaveCount(0);
      });
    }

    test("a map file that is gone shows a message and the reload brings the map back", async ({ page }) => {
      await page.route(MAP_FILES, (route) => route.fulfill({ status: 404, body: "Not found" }));
      await page.goto(routePath(locale, "map"));
      const alert = page.getByRole("alert");
      await expect(alert).toContainText(t.mapError);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.unroute(MAP_FILES);
      await alert.getByRole("button", { name: t.mapReload }).click();
      await mapReady(page, locale);
      await expect(alert).toHaveCount(0);
    });
  });
}
