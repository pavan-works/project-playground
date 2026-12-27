/** Speed budgets that can be checked without Lighthouse: file sizes, and what loads when. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { gzipSync } from "node:zlib";
import { build, openChrome, openPage, serve } from "./lib/site.mjs";

const KB = 1024;
let site, server, browser, html;
before(async () => {
  site = build();
  html = readFileSync(join(site.dir, "index.html"), "utf8");
  server = await serve(site.dir);
  browser = await openChrome();
});
after(async () => {
  await browser?.close();
  await server?.close();
  site?.remove();
});
const zipped = (file) => gzipSync(readFileSync(join(site.dir, file))).length / KB;

describe("file sizes", () => {
  it("first JavaScript stays under 190 KB and CSS under 25 KB, compressed", () => {
    const js = zipped(html.match(/src="(\/assets\/[^"]+\.js)"/)[1]);
    const css = zipped(html.match(/href="(\/assets\/[^"]+\.css)"/)[1]);
    assert.ok(js < 190, `JavaScript is ${js.toFixed(0)} KB`);
    assert.ok(css < 25, `CSS is ${css.toFixed(0)} KB`);
  });
  it("no picture is over 130 KB", () => {
    for (const f of readdirSync(join(site.dir, "assets")).filter((n) => /\.(webp|png|jpe?g)$/.test(n))) {
      const kb = statSync(join(site.dir, "assets", f)).size / KB;
      assert.ok(kb < 130, `${f} is ${kb.toFixed(0)} KB`);
    }
  });
});

describe("loading order", () => {
  it("fetches the hero photo early and no longer waits for fonts.googleapis.com", () => {
    assert.match(html, /rel="preload" as="image"[^>]+portrait-smile-/);
    assert.doesNotMatch(html, /href="https:\/\/fonts\.googleapis\.com/);
  });
  it("leaves the Journey photos and the 3D code for later", async () => {
    const requests = [];
    const context = await browser.newContext();
    await context.route(/googletagmanager/, (r) => r.abort());
    const page = await context.newPage();
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(server.url);
    await page.locator("main#main").waitFor();
    await page.waitForTimeout(800);
    assert.deepEqual(requests.filter((u) => /journey-\d|\/stage-/.test(u)), []);
    await context.close();
  });
  it("every image says how big it is, so nothing jumps", async () => {
    const { page, context } = await openPage(browser, server.url);
    const missing = await page.$$eval("img", (all) => all.filter((i) => !i.getAttribute("width") || !i.getAttribute("height")).map((i) => i.alt || i.src));
    assert.deepEqual(missing, []);
    await context.close();
  });
});
