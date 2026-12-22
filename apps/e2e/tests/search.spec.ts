import { locales } from "../../web/src/i18n/locales.ts";
import { messages } from "../../web/src/i18n/messages.ts";
import { searchMessages } from "../../web/src/i18n/searchText.ts";
import { routePath } from "../../web/src/router.ts";
import { neighbourhoods } from "../src/site.ts";
import { expect, expectAccessible, mapReady, streets, stubPdok, test, visiblePart } from "../src/test.ts";

const { centre } = neighbourhoods;

for (const locale of locales) {
  const t = messages[locale];
  const s = searchMessages[locale];

  test.describe(`address search in ${locale}`, () => {
    test("a suggestion chosen with the keyboard opens its neighbourhood", async ({ page, traffic }) => {
      await stubPdok(page, traffic);
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      const input = page.getByRole("combobox", { name: s.searchLabel });
      await input.fill("dam");
      const options = page.getByRole("listbox", { name: s.searchSuggestions }).getByRole("option");
      await expect(options).toHaveCount(streets.length);
      await expectAccessible(page);

      for (const [index] of streets.entries()) {
        await input.press("ArrowDown");
        const option = options.nth(index);
        await expect(option).toHaveAttribute("aria-selected", "true");
        await expect(input).toHaveAttribute("aria-activedescendant", (await option.getAttribute("id")) ?? "");
        await expect.poll(() => visiblePart(option), { message: `${streets[index]} is in view` }).toBeGreaterThan(0.95);
      }

      await input.press("Enter");
      await expect(page.getByRole("region", { name: centre.name })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(centre.code));
      await expect(options).toHaveCount(0);
    });

    test("no results is announced", async ({ page, traffic }) => {
      await stubPdok(page, traffic, { suggest: () => [] });
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      const input = page.getByRole("combobox", { name: s.searchLabel });
      await input.fill("zzzz");
      await expect(page.getByRole("status").filter({ hasText: s.searchNoResults })).toBeVisible();
      await expect(input).toHaveAttribute("aria-expanded", "false");
      await expectAccessible(page);
    });

    test("a failed search is announced and can be repeated without losing focus", async ({ page, traffic }) => {
      let online = false;
      await stubPdok(page, traffic, { suggest: () => (online ? [{ id: "weg-0", weergavenaam: "Damrak, Amsterdam", type: "weg" }] : null) });
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      const input = page.getByRole("combobox", { name: s.searchLabel });
      await input.fill("dam");
      await expect(page.getByRole("status").filter({ hasText: s.searchError })).toBeVisible();
      await expectAccessible(page);
      online = true;
      const retry = page.getByRole("button", { name: s.searchRetry });
      await retry.focus();
      await retry.press("Enter");
      await expect(input).toBeFocused();
      await expect(page.getByRole("option", { name: "Damrak" })).toBeVisible();
    });

    test("a place that cannot be located is announced", async ({ page, traffic }) => {
      await stubPdok(page, traffic, { lookup: () => null });
      await page.goto(routePath(locale, "map"));
      await mapReady(page, locale);
      const input = page.getByRole("combobox", { name: s.searchLabel });
      await input.fill("dam");
      await expect(page.getByRole("option")).toHaveCount(streets.length);
      await input.press("ArrowDown");
      await input.press("Enter");
      await expect(page.getByRole("status").filter({ hasText: s.searchLocateError.replace("{place}", "Damrak") })).toBeVisible();
      await expect(page.getByRole("link", { name: t.panelDetails })).toHaveCount(0);
      await expect(input).toBeFocused();
    });
  });
}
