/** Shared by the tests: builds the site, serves it the way Vercel does, and opens it in the installed Chrome. */
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createGzip } from "node:zlib";
import { chromium } from "playwright-core";

export const ROOT = resolve(import.meta.dirname, "../..");
export const LIVE = "https://soligepullaiah.vercel.app";
export const read = (file) => readFileSync(join(ROOT, file), "utf8");

/** Builds into a temporary folder, so your own dist/ is never touched. */
export function build() {
  if (process.env.TEST_DIST) return { dir: process.env.TEST_DIST, remove() {} }; // built once by run.mjs
  const dir = mkdtempSync(join(tmpdir(), "portfolio-test-"));
  execFileSync(process.execPath, [join(ROOT, "node_modules/vite/bin/vite.js"), "build", "--outDir", dir, "--emptyOutDir", "--logLevel", "error"], { cwd: ROOT, stdio: "inherit" });
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".pdf": "application/pdf", ".txt": "text/plain", ".xml": "application/xml",
};

/** Serves a build with compression and caching, like Vercel. Never runs the contact API. */
export async function serve(dir) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = normalize(join(dir, path === "/" ? "index.html" : path));
    if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
    const ext = extname(file);
    const zip = [".html", ".js", ".css", ".svg", ".txt", ".xml"].includes(ext);
    res.writeHead(200, {
      "content-type": TYPES[ext] ?? "application/octet-stream",
      "cache-control": path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
      ...(zip ? { "content-encoding": "gzip" } : {}),
    });
    const stream = createReadStream(file);
    (zip ? stream.pipe(createGzip()) : stream).pipe(res);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((ok) => (server.closeAllConnections(), server.close(ok))) };
}

/** The Chrome already on this computer (or Edge). CHROME_PATH points to another one. */
export async function openChrome() {
  const args = ["--enable-gpu", "--ignore-gpu-blocklist"];
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH, args });
  return chromium.launch({ channel: "chrome", args }).catch(() => chromium.launch({ channel: "msedge", args }));
}

/**
 * Opens the page past the 2-second splash. Google Tag Manager is blocked, so test visits never reach your
 * analytics, and the contact API is answered here, so no email is ever sent.
 */
export async function openPage(browser, url, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
  await context.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.abort());
  const sent = [];
  await context.route("**/api/contact", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/googletagmanager|ERR_FAILED/.test(m.text() + m.location().url)) errors.push(m.text());
  });
  await page.goto(url);
  if (options.javaScriptEnabled !== false) await page.locator("main#main").waitFor({ timeout: 15_000 });
  return { page, context, errors, sent };
}
