/**
 * `npm run test:lighthouse`          builds and tests this code
 * `npm run test:lighthouse -- --live` tests the published site
 * Fails when a score drops below the floor. Full reports land in tests/reports/.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { build, LIVE, ROOT, serve } from "./lib/site.mjs";

// floors, not targets: single runs move by several points
const FLOOR = { phone: { performance: 50 }, desktop: { performance: 85 } };
const OTHERS = { accessibility: 100, "best-practices": 95, seo: 100 };
const live = process.argv.includes("--live");
const site = live ? null : build();
const server = live ? null : await serve(site.dir);
const reports = join(ROOT, "tests/reports");
mkdirSync(reports, { recursive: true });

const run = (device) =>
  new Promise((ok, fail) => {
    const out = join(reports, `lighthouse-${live ? "live-" : ""}${device}`);
    const args = ["-y", "lighthouse@12", live ? LIVE : server.url, "--quiet", "--output=json", "--output=html", `--output-path="${out}"`, '--chrome-flags="--headless=new"'];
    if (device === "desktop") args.push("--preset=desktop");
    spawn("npx", args, { shell: true, stdio: ["ignore", "ignore", "inherit"] }).on("error", fail).on("exit", () => {
      try {
        ok(JSON.parse(readFileSync(`${out}.report.json`, "utf8")));
      } catch (e) {
        fail(e);
      }
    });
  });

let failed = false;
try {
  for (const device of ["phone", "desktop"]) { // one after the other: two at once would slow each other down
    const r = await run(device);
    console.log(`\n${device}`);
    for (const [id, floor] of Object.entries({ ...FLOOR[device], ...OTHERS })) {
      const score = Math.round((r.categories[id].score ?? 0) * 100);
      failed ||= score < floor;
      console.log(`  ${score < floor ? "✖" : "✔"} ${r.categories[id].title.padEnd(16)} ${String(score).padStart(3)}  (floor ${floor})`);
    }
    for (const id of ["first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "cumulative-layout-shift"]) console.log(`    ${r.audits[id].title.padEnd(26)} ${r.audits[id].displayValue ?? "not measured"}`);
  }
  console.log(`\nFull reports: ${reports}`);
} finally {
  await server?.close();
  site?.remove();
}
process.exitCode = failed ? 1 : 0;
