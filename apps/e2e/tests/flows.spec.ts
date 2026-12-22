import { dataPaths } from "@fiets/core";
import { locales } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { neighbourhoodPath } from "../../web/src/neighbourhoodRoute.ts";
import { routePath } from "../../web/src/router.ts";
import { neighbourhoods } from "../src/site.ts";
import { expect, mapReady, tabTo, test } from "../src/test.ts";

const { west, centre } = neighbourhoods;

for (const locale of locales) {
  const t = messages[locale];
  const other = locale === "en" ? "nl" : "en";

  test.describe(`flows in ${locale}`, () => {
    test("the map draws the neighbourhoods from the static data and opens the one clicked", async ({ page, traffic }) => {
      await page.goto(routePath(locale, "map"));
      const map = await mapReady(page, locale);
      expect(new Set(traffic.data)).toEqual(new Set([dataPaths.summary, dataPaths.neighbourhoods, dataPaths.map]));
      expect(traffic.external.filter((url) => url.includes("onrender.com"))).toEqual([]);

      const box = await map.boundingBox();
      if (!box) throw new Error("the map has no size");
      const panel = page.getByRole("region", { name: centre.name });
      await expect(async () => {
        await map.click({ position: { x: box.width / 2, y: box.height * 0.3 } });
        await expect(panel).toBeVisible({ timeout: 500 });
      }).toPass();
      await panel.getByRole("link", { name: t.panelDetails }).click();
      await expect(page).toHaveURL(neighbourhoodPath(locale, centre.code));
      await expect(page.getByRole("heading", { level: 1, name: centre.name })).toBeVisible();
    });

    test("a neighbourhood opens from the ranking with its figures and chart", async ({ page, traffic }) => {
      await page.goto(routePath(locale, "home"));
      await page.getByRole("navigation", { name: t.pages.navLabel }).getByRole("link", { name: t.pages.navRanking }).click();
      await page.getByRole("searchbox", { name: t.pages.rankingSearch }).fill("plancius");
      const rows = page.getByRole("table").getByRole("link");
      await expect(rows).toHaveCount(1);
      await rows.click();

      await expect(page).toHaveURL(neighbourhoodPath(locale, west.code));
      const heading = page.getByRole("heading", { level: 1, name: west.name });
      await expect(heading).toBeFocused();
      await expect(page.getByRole("region", { name: t.detailLastTwelve })).toContainText("40");
      await expect(page.getByRole("region", { name: t.detailRateHeading })).toContainText(/123[.,]1/);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(traffic.data).toContain(dataPaths.series(west.code));

      await page.goBack();
      await expect(page).toHaveURL(routePath(locale, "ranking"));
    });

    test("changing the language keeps the page", async ({ page }) => {
      const languages = (from: typeof locale) => page.getByRole("navigation", { name: messages[from].languageSwitchLabel });
      const switchLanguage = (from: typeof locale, to: typeof locale) => languages(from).getByRole("link", { name: messages[from].languageName[to] }).click();

      const pages: [string, string][] = [
        [routePath(locale, "map"), routePath(other, "map")],
        [routePath(locale, "ranking"), routePath(other, "ranking")],
        [routePath(locale, "about"), routePath(other, "about")],
        [neighbourhoodPath(locale, west.code), neighbourhoodPath(other, west.code)],
      ];
      for (const [from, to] of pages) {
        await page.goto(from);
        await switchLanguage(locale, other);
        await expect(page).toHaveURL(to);
        await expect(page.locator("html")).toHaveAttribute("lang", other);
      }
      await expect(page.getByRole("heading", { level: 1, name: west.name })).toBeVisible();
      await expect(page.getByRole("heading", { name: messages[other].detailLastTwelve })).toBeVisible();
    });

    for (const [name, path, file] of [
      ["map", routePath(locale, "map"), dataPaths.map],
      ["ranking", routePath(locale, "ranking"), dataPaths.neighbourhoods],
      ["neighbourhood", neighbourhoodPath(locale, west.code), dataPaths.summary],
      ["chart", neighbourhoodPath(locale, west.code), dataPaths.series(west.code)],
    ] as const) {
      test(`the ${name} recovers from a data failure`, async ({ page }) => {
        const url = `**${file}`;
        await page.route(url, (route) => route.abort());
        await page.goto(path);
        const alert = page.getByRole("alert");
        await expect(alert).toContainText(t.loadError);
        await page.unroute(url);
        await alert.getByRole("button", { name: t.retry }).click();
        await expect(alert).toHaveCount(0);
        if (name === "map") await mapReady(page, locale);
        else if (name === "ranking") await expect(page.getByRole("table").getByRole("link")).toHaveCount(3);
        else await expect(page.getByRole("heading", { level: 1, name: west.name })).toBeVisible();
        if (name === "chart") await expect(page.getByText(t.chartLoading)).toHaveCount(0);
      });
    }

    test("the keyboard reaches the ranking controls and opens a neighbourhood", async ({ page }) => {
      await page.goto(routePath(locale, "ranking"));
      const table = page.getByRole("table");
      await expect(table).toBeVisible();
      const nav = page.getByRole("navigation", { name: t.pages.navLabel });
      await tabTo(page, nav.getByRole("link", { name: t.pages.navMap }));
      await tabTo(page, page.getByRole("navigation", { name: t.languageSwitchLabel }).getByRole("link", { name: t.languageName[other] }));
      await tabTo(page, page.getByRole("searchbox", { name: t.pages.rankingSearch }));
      await tabTo(page, page.getByRole("radio", { name: t.pages.rankingPresetThefts }));
      await tabTo(page, table.getByRole("button", { name: t.pages.rankingNeighbourhood }));
      await page.keyboard.press("Enter");
      await expect(table.getByRole("columnheader", { name: t.pages.rankingNeighbourhood })).toHaveAttribute("aria-sort", /ascending|descending/);
      await tabTo(page, table.getByRole("link", { name: west.name }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { level: 1, name: west.name })).toBeFocused();
    });

    test("the keyboard moves over the map and opens a neighbourhood", async ({ page }) => {
      await page.goto(routePath(locale, "map"));
      const map = await mapReady(page, locale);
      await tabTo(page, map);
      await page.keyboard.press("ArrowLeft");
      await expect(page.getByRole("status").filter({ hasText: west.name })).toHaveCount(1);
      await page.keyboard.press("Enter");
      const panel = page.getByRole("region", { name: west.name });
      await expect(panel).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
      await expect(map).toBeFocused();
      await tabTo(page, page.getByRole("button", { name: t.zoomIn }));
      await tabTo(page, page.getByRole("button", { name: t.zoomOut }));
    });
  });
}
