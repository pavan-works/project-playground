# Tests

Everything runs against your code in the Chrome already on this computer (Edge works too). Needs Node 22.18 or newer.

| Command | What it checks | Time |
|---|---|---|
| `npm test` | Types, then every `*.test.mjs` file below | about 1 min |
| `npm test -- page` | Only the files whose name contains "page" | less |
| `npm run test:lighthouse` | Lighthouse scores of this code, phone and desktop. Add `-- --live` for the published site | about 1 min |
| `npm run test:live` | The published site after a push: AI crawlers, search files, redirect, headers, contact API, every outside link | seconds |
| `npm run test:pagespeed` | Google PageSpeed Insights for the published site. Needs a free key in `PAGESPEED_API_KEY`, otherwise it gives you the link to open | about 1 min |

| File | Covers |
|---|---|
| `seo-crawlers.test.mjs` | Text for AI and search crawlers, robots.txt, sitemap.xml, meta tags, structured data, `vercel.json` |
| `speed.test.mjs` | File size limits, what loads early and what waits, image sizes |
| `analytics.test.mjs` | Tag Manager is installed; each click sends the right event, with no personal data |
| `contact-api.test.mjs` | The form's server code: valid, invalid, bots, rate limit, email service down |
| `page.test.mjs` | 320 to 1920 px wide, links, contact form, keyboard use, no JavaScript, 3D scenes |
| `lib/site.mjs` | Shared: builds to a temporary folder, serves it like Vercel, opens Chrome |

**Safe to run any time.** Google Tag Manager is blocked, so tests never count as visitors, and the contact API is replaced,
so no email is sent. Two exceptions: Lighthouse and PageSpeed load the page like a real visitor, so they do show up in
analytics; `test:live` sends one empty request to the real contact API, which refuses it before any email is written.

If you rename an analytics event, change it in three places: `src/lib/analytics.ts`, the Tag Manager trigger, and the
`TRACKED` list in `analytics.test.mjs`.
