/** Search engines and AI crawlers: the text they can read, robots.txt, sitemap.xml, meta tags, structured data. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { build, LIVE, read } from "./lib/site.mjs";

let site, html, text;
before(() => {
  site = build();
  html = readFileSync(join(site.dir, "index.html"), "utf8");
  text = html.slice(html.indexOf('id="static"')).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
});
after(() => site.remove());
const attr = (re) => html.match(re)?.[1];

describe("AI and search crawlers (no JavaScript)", () => {
  it("finds the page's facts in the raw HTML", () => {
    for (const fact of ["Solige Pullaiah", "Hrud.ai", "Hyderabad", "DevTools Control Center", "Ollama LLM Document Assistant", "LaMaTEPP", "Vignan's IIT"]) {
      assert.ok(text.includes(fact), `missing from the raw HTML: ${fact}`);
    }
  });
  it("lists every project and paper that is in src/data.ts", () => {
    const data = read("src/data.ts");
    const work = data.slice(data.indexOf("WORK_PROJECTS"));
    const personal = data.slice(data.indexOf("  projects: ["), data.indexOf("WORK_PROJECTS"));
    const titles = [...work.matchAll(/id: "w-[^]*?title: "([^"]+)"/g), ...personal.matchAll(/id: "[pr]\d+",\s+title: "([^"]+)"/g)].map((m) => m[1]);
    assert.ok(titles.length >= 11, `only ${titles.length} titles found in data.ts`);
    for (const t of titles) assert.ok(text.includes(t), `missing from the raw HTML: ${t}`);
  });
  it("has one h1, and headings for each part", () => {
    assert.equal(html.match(/<h1/g)?.length, 1);
    assert.ok(html.match(/<h2/g)?.length >= 6);
  });
});

describe("search files", () => {
  it("robots.txt lets crawlers in and names the sitemap", () => {
    const robots = read("public/robots.txt");
    assert.match(robots, /User-agent:\s*\*/i);
    assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/im);
    assert.ok(robots.includes(`Sitemap: ${LIVE}/sitemap.xml`));
  });
  it("sitemap.xml lists the home page", () => assert.ok(read("public/sitemap.xml").includes(`<loc>${LIVE}/</loc>`)));
});

describe("meta tags", () => {
  it("title and description have a useful length", () => {
    const title = attr(/<title>([^<]+)/).replace(/&amp;/g, "&");
    const description = attr(/name="description"\s+content="([^"]+)/);
    assert.ok(title.length >= 20 && title.length <= 65, `title is ${title.length} characters`);
    assert.ok(description.length >= 80 && description.length <= 200, `description is ${description.length} characters`);
  });
  it("canonical and share picture point to the live site, and the picture exists", () => {
    assert.equal(attr(/rel="canonical" href="([^"]+)/), `${LIVE}/`);
    const image = attr(/property="og:image" content="([^"]+)/);
    assert.ok(image.startsWith(LIVE));
    assert.ok(existsSync(join(site.dir, image.slice(LIVE.length))), `${image} is not in the build`);
  });
  it("does not ask search engines to stay away", () => assert.doesNotMatch(html, /noindex/i));
});

describe("structured data", () => {
  it("is valid JSON-LD with the site, the profile page and the person linked together", () => {
    const graph = JSON.parse(attr(/<script type="application\/ld\+json">([^]*?)<\/script>/))["@graph"];
    const by = (t) => graph.find((n) => n["@type"] === t);
    assert.ok(by("WebSite") && by("ProfilePage") && by("Person"));
    assert.equal(by("ProfilePage").mainEntity["@id"], by("Person")["@id"]);
    assert.equal(by("Person").name, "Solige Pullaiah");
  });
});

describe("vercel.json", () => {
  const config = JSON.parse(read("vercel.json"));
  it("sends the old resume link to a file that exists", () => {
    const r = config.redirects.find((x) => x.source.endsWith(".pdf"));
    assert.ok(existsSync(join(site.dir, r.destination)), `${r.destination} is not in the build`);
  });
  it("sets long caching and the security headers", () => {
    const headers = Object.fromEntries(config.headers.flatMap((h) => h.headers).map((h) => [h.key, h.value]));
    assert.match(headers["Cache-Control"], /immutable/);
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["X-Frame-Options"], "SAMEORIGIN");
    assert.ok(headers["Referrer-Policy"] && headers["Cross-Origin-Opener-Policy"]);
  });
});
