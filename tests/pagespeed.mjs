/**
 * `npm run test:pagespeed`: Google PageSpeed Insights scores for the published site.
 * Without a key Google's shared daily quota is usually used up. A free key fixes that:
 * https://developers.google.com/speed/docs/insights/v5/get-started  → set PAGESPEED_API_KEY in your terminal.
 */
import { LIVE } from "./lib/site.mjs";

const page = `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(`${LIVE}/`)}`;
const results = await Promise.all(
  ["mobile", "desktop"].map(async (strategy) => {
    const q = new URLSearchParams({ url: `${LIVE}/`, strategy });
    for (const c of ["performance", "accessibility", "best-practices", "seo"]) q.append("category", c);
    if (process.env.PAGESPEED_API_KEY) q.set("key", process.env.PAGESPEED_API_KEY);
    const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(120_000) });
    return { strategy, status: res.status, body: await res.json() };
  }),
);
for (const { strategy, status, body } of results) {
  console.log(`\n${strategy}`);
  if (status !== 200) {
    console.log(status === 429 ? "  Google's daily quota without a key is used up." : `  Google answered ${status}: ${body.error?.message}`);
    process.exitCode = 1;
    continue;
  }
  const { categories, audits } = body.lighthouseResult;
  for (const c of Object.values(categories)) console.log(`  ${c.title.padEnd(16)} ${c.score === null ? "no score" : Math.round(c.score * 100)}`);
  for (const id of ["first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "cumulative-layout-shift"]) console.log(`    ${audits[id].title.padEnd(26)} ${audits[id].displayValue ?? audits[id].errorMessage}`);
}
if (process.exitCode) console.log(`\nOpen it in the browser instead: ${page}`);
