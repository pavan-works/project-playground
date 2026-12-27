/** `npm test`: builds the site once, then runs every *.test.mjs against that build. */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { build, ROOT } from "./lib/site.mjs";

const wanted = process.argv.slice(2); // `npm test -- page` runs only page.test.mjs
const files = readdirSync(join(ROOT, "tests")).filter((f) => f.endsWith(".test.mjs") && (!wanted.length || wanted.some((w) => f.includes(w))));
if (!files.length) {
  console.error(`No test file matches: ${wanted.join(", ")}`);
  process.exit(1);
}
const types = spawnSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"), "--noEmit", "--strict", "--noUnusedLocals"], { cwd: ROOT, stdio: "inherit" });
if (types.status) process.exit(types.status);
console.log("✔ types");

const site = build();
try {
  const run = spawnSync(process.execPath, ["--test", "--test-reporter=spec", ...files.map((f) => join("tests", f))], { cwd: ROOT, stdio: "inherit", env: { ...process.env, TEST_DIST: site.dir } });
  process.exitCode = run.status ?? 1;
} finally {
  site.remove();
}
