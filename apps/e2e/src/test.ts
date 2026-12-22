import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import type { Locale } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";

const TILES = "https://tiles.openfreemap.org";
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

const basemap = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#f2f2f0" } }],
};

export interface Traffic {
  data: string[];
  external: string[];
  problems: string[];
}

export const test = base.extend<{ traffic: Traffic }>({
  traffic: [
    async ({ context, page, baseURL }, use) => {
      const traffic: Traffic = { data: [], external: [], problems: [] };
      const own = new URL(baseURL ?? "").origin;
      context.on("request", (request) => {
        const url = new URL(request.url());
        if (url.origin === own && url.pathname.startsWith("/data/")) traffic.data.push(url.pathname);
        if (url.protocol.startsWith("http") && url.origin !== own && url.origin !== TILES) traffic.external.push(request.url());
      });
      page.on("pageerror", (error) => traffic.problems.push(error.message));
      page.on("console", (message) => {
        if (/content security policy|webgl/i.test(message.text()) && message.type() === "error") traffic.problems.push(message.text());
      });
      await context.route(
        (url) => url.origin !== own && url.protocol.startsWith("http"),
        (route) => {
          if (new URL(route.request().url()).origin !== TILES) return route.abort();
          return route.fulfill({ json: basemap, headers: { "access-control-allow-origin": "*" } });
        },
      );
      await use(traffic);
      expect(traffic.external, "requests to other origins").toEqual([]);
      expect(traffic.problems, "page errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).options({ rules: { "target-size": { enabled: true } } }).analyze();
  expect(violations.map(({ id, help, nodes }) => ({ id, help, nodes: nodes.map((node) => `${node.target.join(" ")}: ${node.failureSummary}`) }))).toEqual([]);
}

export async function mapReady(page: Page, locale: Locale): Promise<Locator> {
  const map = page.getByRole("application", { name: messages[locale].mapLabel });
  await expect(map).toHaveAttribute("aria-busy", "false", { timeout: 15_000 });
  return map;
}

export async function tabTo(page: Page, target: Locator, limit = 25) {
  for (let presses = 0; presses < limit; presses++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`${target} not reached with ${limit} presses of Tab`);
}
