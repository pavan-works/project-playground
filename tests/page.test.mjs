/** The page in a real browser: phone to desktop widths, links, the contact form, keyboard use, 3D project scenes. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { build, openChrome, openPage, serve } from "./lib/site.mjs";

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

/** Scrolls through the page so everything that appears on scroll has appeared. */
const scrollThrough = (page) =>
  page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
  });

describe("every screen size", { concurrency: 2 }, () => {
  for (const [name, width, height] of [["small phone", 320, 640], ["phone", 375, 812], ["tablet", 768, 1024], ["laptop", 1366, 768], ["desktop", 1920, 1080]]) {
    it(`${name} (${width} px): nothing scrolls sideways, no heading is cut off, no console errors`, async () => {
      const { page, context, errors } = await openPage(browser, server.url, { viewport: { width, height } });
      await scrollThrough(page);
      const found = await page.evaluate(() => ({
        sideways: document.documentElement.scrollWidth - innerWidth,
        cut: [...document.querySelectorAll("main h2, main h3, main button, main a")]
          .filter((e) => e.offsetParent && e.textContent.trim() && !e.closest("[aria-hidden=true], .skill-marquee"))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
          })
          .map((e) => e.textContent.trim().slice(0, 40)),
      }));
      assert.ok(found.sideways <= 0, `${found.sideways} px too wide`);
      assert.deepEqual(found.cut, []);
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
});

describe("links", () => {
  it("every #link has a section, and every file link has a file", async () => {
    const { page, context } = await openPage(browser, server.url);
    const { broken, files } = await page.evaluate(() => {
      const hrefs = [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")))];
      return { broken: hrefs.filter((h) => h.startsWith("#") && h.length > 1 && !document.getElementById(h.slice(1))), files: hrefs.filter((h) => h.startsWith("/") && h.length > 1 && !h.startsWith("/#")) };
    });
    assert.deepEqual(broken, []);
    for (const f of files) assert.ok(existsSync(join(site.dir, f.split("#")[0])), `${f} is not in the build`);
    await context.close();
  });
  it("a link to a section still lands there after the splash", async () => {
    const { page, context } = await openPage(browser, `${server.url}/#contact`);
    await page.waitForFunction(() => Math.abs(document.getElementById("contact").getBoundingClientRect().top) < 80, null, { timeout: 5000 });
    await context.close();
  });
});

describe("contact form", () => {
  it("goes to the first field that needs fixing, then sends once", async () => {
    const { page, context, sent } = await openPage(browser, server.url, { viewport: { width: 375, height: 812 } });
    const button = page.locator('#contact button[type="submit"]');
    await button.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "c-first");
    assert.equal(sent.length, 0);
    await page.fill("#c-first", "Test");
    await page.fill("#c-last", "Visitor");
    await page.fill("#c-reach", "visitor@example.com");
    await page.fill("#c-msg", "Hello from an automated test.");
    await page.locator('#contact form input[type="checkbox"]').check({ force: true });
    await button.click();
    await page.waitForFunction(() => /Sent/.test(document.querySelector('#contact button[type="submit"]').textContent));
    assert.equal(sent.length, 1);
    assert.ok(sent[0].elapsedMs > 0);
    await context.close();
  });

  it("WhatsApp opens a chat with the message typed in, asks only for what it needs, and is not counted as a sent form", async () => {
    const { page, context, sent } = await openPage(browser, server.url);
    await page.evaluate(() => (window.open = (url) => void (window.opened = url)));
    await page.locator('input[name="medium"][value="whatsapp"]').check({ force: true });
    assert.equal(await page.locator("#c-reach, #c-ok").count(), 0);
    await page.fill("#c-first", "Test");
    await page.fill("#c-msg", "Tea & code at 5?");
    await page.locator('#contact button[type="submit"]').click();
    const url = new URL(await page.evaluate(() => window.opened));
    assert.match(url.href, /^https:\/\/wa\.me\/\d{12}\?/);
    assert.match(url.searchParams.get("text"), /this is Test\. Tea & code at 5\?/);
    assert.equal(sent.length, 0);
    const events = await page.evaluate(() => window.dataLayer.map((d) => d.event + ":" + d.link));
    assert.ok(events.includes("contact_link_click:whatsapp"));
    assert.ok(!events.some((e) => e.startsWith("contact_form_sent")));
    await context.close();
  });

  it("Call shows the number and no form fields", async () => {
    const { page, context } = await openPage(browser, server.url);
    await page.locator('input[name="medium"][value="call"]').check({ force: true });
    assert.equal(await page.locator("#c-first, #c-msg, #contact button[type=submit]").count(), 0);
    assert.match(await page.locator('#contact form a[href^="tel:"]').getAttribute("href"), /^tel:\+\d{12}$/);
    await context.close();
  });
});

describe("keyboard and screen readers", () => {
  it("the resume window takes the focus, closes with Escape and gives the focus back", async () => {
    const { page, context } = await openPage(browser, server.url);
    const opener = page.getByRole("button", { name: /resume/i }).first();
    await opener.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Close resume");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => /resume/i.test(document.activeElement?.textContent ?? ""));
    await context.close();
  });
  it("nothing hidden can be reached with the Tab key", async () => {
    const { page, context } = await openPage(browser, server.url);
    const reachable = await page.$$eval("[aria-hidden=true]", (all) =>
      all.flatMap((h) => [...h.querySelectorAll("a[href], button, input, textarea")]).filter((e) => !e.closest("[inert]") && e.tabIndex >= 0).map((e) => e.outerHTML.slice(0, 80)),
    );
    assert.deepEqual(reachable, []);
    await context.close();
  });
  it("without JavaScript the page's text is there to read", async () => {
    const { page, context } = await openPage(browser, server.url, { javaScriptEnabled: false });
    assert.ok(await page.locator("#static h1").isVisible());
    await context.close();
  });
});

/** True when this computer can run the 3D scenes (some servers and virtual machines cannot). */
const has3d = (page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
const showWorks = (page) => page.locator("#works .pv").first().evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));

describe("3D project scenes", () => {
  it("all eleven start without errors, and move", async (t) => {
    const { page, context, errors } = await openPage(browser, server.url);
    if (!(await has3d(page))) return t.skip("no usable WebGL here");
    await page.getByText(/projects at hrud\.ai \(/i).click();
    await page.waitForFunction(() => document.querySelectorAll(".pv").length === 11);
    for (const v of await page.locator(".pv").all()) {
      await v.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForFunction((e) => e.dataset.visual === "3d", await v.elementHandle(), { timeout: 15_000 });
    }
    const last = page.locator(".pv canvas").last();
    const picture = () => last.evaluate((c) => c.toDataURL());
    const one = await picture();
    await page.waitForTimeout(700);
    assert.notEqual(await picture(), one, "the last scene stands still");
    assert.deepEqual(errors, []);
    await context.close();
  });
  it("shows a still picture to people who prefer reduced motion", async (t) => {
    const { page, context } = await openPage(browser, server.url, { reducedMotion: "reduce" });
    if (!(await has3d(page))) return t.skip("no usable WebGL here");
    await showWorks(page);
    const v = page.locator("#works .pv").first();
    await page.waitForFunction((e) => e.dataset.visual === "3d", await v.elementHandle(), { timeout: 15_000 });
    const picture = () => v.locator("canvas").evaluate((c) => c.toDataURL());
    const one = await picture();
    await page.waitForTimeout(600);
    assert.equal(await picture(), one);
    await context.close();
  });
  it("keeps the flat drawings where WebGL is missing", async () => {
    const errors = [];
    const plain = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await plain.route(/googletagmanager/, (r) => r.abort());
    await plain.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(type) ? null : real.call(this, type, ...rest);
      };
    });
    const p = await plain.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(server.url);
    await p.locator("main#main").waitFor();
    await showWorks(p);
    await p.waitForTimeout(1500);
    assert.equal(await p.locator("#works .pv").first().getAttribute("data-visual"), "svg");
    assert.ok(await p.locator("#works .pv svg").first().isVisible());
    assert.deepEqual(errors, []);
    await plain.close();
  });
});
