/** `npm run test:live`: the published site, plus every outside link on it. Run it after a push has gone live. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIVE, read } from "./lib/site.mjs";

const get = (path, init) => fetch(LIVE + path, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...init });

describe(`live site: ${LIVE}`, () => {
  for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "Googlebot"]) {
    it(`${bot} can read the page's text`, async () => {
      const res = await get("/", { headers: { "user-agent": bot } });
      assert.equal(res.status, 200);
      assert.match(await res.text(), /id="static"[^]*Hrud\.ai[^]*LaMaTEPP/);
    });
  }
  it("robots.txt and sitemap.xml are served", async () => {
    for (const f of ["robots.txt", "sitemap.xml"]) assert.equal((await (await get(`/${f}`)).text()).replace(/\r/g, "").trim(), read(`public/${f}`).replace(/\r/g, "").trim());
  });
  it("the old resume link redirects to the new file", async () => {
    const res = await get("/Solige_Pullaiah_Resume_AI.pdf");
    assert.ok([307, 308].includes(res.status));
    assert.equal((await get(new URL(res.headers.get("location"), LIVE).pathname)).headers.get("content-type"), "application/pdf");
  });
  it("sends the security headers and long caching", async () => {
    const home = await get("/");
    assert.equal(home.headers.get("x-content-type-options"), "nosniff");
    assert.equal(home.headers.get("x-frame-options"), "SAMEORIGIN");
    const js = (await home.text()).match(/src="(\/assets\/[^"]+\.js)"/)[1];
    assert.match((await get(js)).headers.get("cache-control"), /immutable/);
  });
  it("the contact API is awake and refuses an empty message", async () => {
    // an empty JSON object is rejected before any email is written
    const res = await get("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(res.status, 400);
  });
});

describe("outside links", { concurrency: 6 }, () => {
  const source = read("src/data.ts") + read("src/App.tsx") + read("src/components/WorkExperience.tsx");
  const urls = [...new Set([...source.matchAll(/(?:href|link|github|paperUrl|logo|imageUrl)\s*[:=]\s*"(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];
  for (const url of urls) {
    it(url, async () => {
      const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20_000) });
      // LinkedIn answers 999 and X 4xx to anything that is not a person's browser; that is not a broken link
      if (/linkedin\.com|x\.com|wa\.me/.test(url)) return;
      assert.ok(res.ok, `answered ${res.status}`);
    });
  }
});
