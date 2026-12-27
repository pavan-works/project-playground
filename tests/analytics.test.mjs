/** Analytics: Tag Manager is installed, and each click sends the event GA4 expects. Nothing reaches Google from here. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { build, openChrome, openPage, serve } from "./lib/site.mjs";

/** The names the Tag Manager trigger listens for. A renamed event would silently stop being counted. */
const TRACKED = ["resume_download", "resume_open_tab", "resume_preview_open", "hire_me_click", "contact_link_click", "social_click", "case_study_open", "contact_form_sent"];

let site, server, browser;
before(async () => {
  site = build();
  server = await serve(site.dir);
  browser = await openChrome();
});
after(async () => {
  await browser?.close();
  await server?.close();
  site?.remove();
});

describe("analytics", () => {
  it("loads the Tag Manager container", () => {
    const html = readFileSync(join(site.dir, "index.html"), "utf8");
    assert.equal(html.match(/GTM-TL89NBZ2/g)?.length, 2, "expected the script and the noscript copy");
  });

  it("sends one event per action, with known names and no personal data", async () => {
    const { page, context } = await openPage(browser, server.url);
    // follow no link: only the click matters here
    await page.evaluate(() => document.addEventListener("click", (e) => e.target.closest("a")?.getAttribute("href")?.startsWith("#") || (e.target.closest("a") && e.preventDefault())));
    const events = () => page.evaluate(() => window.dataLayer.filter((d) => d.event && !d.event.startsWith("gtm.")));
    const click = (selector) => page.locator(selector).first().evaluate((el) => el.click());

    await click('a[href="#contact"]');
    await click('a[href*="linkedin.com/"]');
    await click('a[href^="mailto:"]');
    await click("#works [data-project-card]");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: /resume/i }).first().click();
    await page.getByRole("dialog").locator("a[download]").click();

    const got = await events();
    const names = got.map((e) => e.event);
    for (const name of ["hire_me_click", "social_click", "contact_link_click", "case_study_open", "resume_preview_open", "resume_download"]) {
      assert.equal(names.filter((n) => n === name).length, 1, `${name}: ${JSON.stringify(names)}`);
    }
    for (const n of names) assert.ok(TRACKED.includes(n), `${n} is not in the Tag Manager trigger`);
    assert.doesNotMatch(JSON.stringify(got), /@|\+?\d{10}/, "an event carries an email or phone number");
    await context.close();
  });
});
