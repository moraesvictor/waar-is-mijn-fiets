import { locales } from "../../web/src/i18n/locales.ts";
import { routePath } from "../../web/src/router.ts";
import { COUNTER, test } from "../src/test.ts";

const REPORT = "https://cloudflareinsights.com";

for (const locale of locales) {
  test(`the content policy lets the visit counter report in ${locale}`, async ({ page, traffic }) => {
    traffic.expected.add(REPORT);
    await page.route(`${COUNTER}/beacon.min.js`, (route) =>
      route.fulfill({
        contentType: "text/javascript",
        headers: { "access-control-allow-origin": "*" },
        body: `fetch("${REPORT}/cdn-cgi/rum", { method: "POST" }).catch(() => {});`,
      }),
    );
    const report = page.waitForRequest(`${REPORT}/cdn-cgi/rum`);
    await page.goto(routePath(locale, "home"));
    await report;
  });
}
