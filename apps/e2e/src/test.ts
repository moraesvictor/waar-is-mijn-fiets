import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import type { Locale } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { neighbourhoods } from "./site.ts";

const TILES = "https://tiles.openfreemap.org";
export const COUNTER = "https://static.cloudflareinsights.com";
const PDOK = "https://api.pdok.nl";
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
  expected: Set<string>;
}

export const test = base.extend<{ traffic: Traffic }>({
  traffic: [
    async ({ context, page, baseURL }, use) => {
      const traffic: Traffic = { data: [], external: [], problems: [], expected: new Set([TILES, COUNTER]) };
      const own = new URL(baseURL ?? "").origin;
      context.on("request", (request) => {
        const url = new URL(request.url());
        if (url.origin === own && url.pathname.startsWith("/data/")) traffic.data.push(url.pathname);
        if (url.protocol.startsWith("http") && url.origin !== own && !traffic.expected.has(url.origin)) traffic.external.push(request.url());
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

export interface PdokReplies {
  suggest?: () => object[] | null;
  lookup?: () => object[] | null;
}

export const streets = ["Damrak", "Damstraat", "Damsteeg", "Damlaan", "Dampad", "Damkade", "Damhof"];

export async function stubPdok(page: Page, traffic: Traffic, replies: PdokReplies = {}) {
  traffic.expected.add(PDOK);
  const suggest = replies.suggest ?? (() => streets.map((street, index) => ({ id: `weg-${index}`, weergavenaam: `${street}, Amsterdam`, type: "weg" })));
  const lookup = replies.lookup ?? (() => [{ id: "weg-1", weergavenaam: "Damstraat, Amsterdam", centroide_ll: "POINT(4.89 52.37)", buurtcode: neighbourhoods.centre.code }]);
  await page.route(`${PDOK}/**`, (route) => {
    const docs = new URL(route.request().url()).pathname.endsWith("/lookup") ? lookup() : suggest();
    const headers = { "access-control-allow-origin": "*" };
    return docs ? route.fulfill({ json: { response: { docs } }, headers }) : route.fulfill({ status: 503, headers });
  });
}

export async function visiblePart(target: Locator): Promise<number> {
  return target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((step) => step / 10);
    const points = steps.flatMap((x) => steps.map((y) => document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)));
    return points.filter((hit) => hit && element.contains(hit)).length / points.length;
  });
}
