# Launch checklist: getting the portfolio found

What is done in the code, and what only the owner can do because it needs a personal account.
Site: https://soligepullaiah.vercel.app/ · Written 2026-12-28.

## Status

| Step | Status |
|---|---|
| Sitemap, robots.txt | Done: `public/sitemap.xml`, `public/robots.txt` (live after the next push to `main`) |
| Google Analytics | Done: GA4 `G-8BCR079P25` runs through Tag Manager `GTM-TL89NBZ2` |
| Conversion tracking | Events are sent. **Owner:** mark them as key events (step 2) |
| Lighthouse | Done, results below |
| Mobile layout, broken links, form and buttons | Done, see `portfolio.md` §10 item 53 |
| Text for AI answer engines (AEO) | Done: `vite.static-content.ts` puts the real text in the page's HTML |
| Structured data | Done: `WebSite`, `ProfilePage` and `Person` in `index.html` |
| Search Console, sitemap submission, indexing | **Owner** (step 1) |
| GitHub, LinkedIn and other profile links | **Owner** (step 3) |
| Articles and Reddit | **Owner** (step 4) |
| Own domain | Optional, **owner** (step 5) |

## Lighthouse (2026-12-28)

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Live site, phone | 63 | 97 | 100 | 100 |
| New build, phone | 65 | 100 | 100 | 100 |
| New build, desktop | 94 | 100 | 100 | 100 |

One run each; the new build ran on a local server, and scores move by a few points between runs.
On a phone the main content appears at 6.0 s in the slowed-down test (was 7.6 s). The largest remaining parts are the
2-second splash (kept by choice), Google Fonts and Tag Manager.

## Owner steps

### 1. Google Search Console (about 10 minutes, after the push)

1. Open https://search.google.com/search-console with the Google account that owns the Tag Manager container.
2. Add property → **URL prefix** → `https://soligepullaiah.vercel.app/`. ("Domain" will not work: Vercel owns `vercel.app`.)
3. Verify with **Google Tag Manager**. The snippet is already where Google asks for it. If it fails, choose
   **HTML tag**, copy the tag and ask for it to be added to `index.html`.
4. Sitemaps → enter `sitemap.xml` → Submit.
5. URL inspection → paste the home page → **Request indexing**.
6. Look again after a week: Pages → the home page should be under "Indexed".

### 2. Analytics (about 5 minutes)

1. GA4 → Admin → **Key events** → add `contact_form_sent`, `resume_download` and `hire_me_click`.
   On 2026-12-28 only Google's defaults (`purchase`, `qualify_lead`, `close_convert_lead`) were marked.
2. GA4 → Admin → Data collection → **User-provided data collection**. The container has automatic collection switched on,
   which can read email addresses and phone numbers from the page, including what visitors type. A portfolio does not
   need it: turn it off.

### 3. Links back to the site

A link from a profile you control is an easy, honest backlink.

- **GitHub** (`puli-pro`): the profile has no name, bio or website. Suggested:
  - Name: `Solige Pullaiah` · Location: `Hyderabad, India` · Website: `https://soligepullaiah.vercel.app/`
  - Bio: `AI Engineer at Hrud.ai. RAG pipelines, LLM agents and low-resource machine translation.`
  - Add a description to `Ollama-llm-document-assistant` and `agents`.
- **LinkedIn:** Contact info → Website, and add the site to Featured.
- **X, Kaggle, Hugging Face, Peerlist:** add the same link wherever you have an account.
- Local business directories are for shops and services; skip them.

### 4. Content (E-E-A-T)

Google looks for experience, expertise, authoritativeness and trust. Write about things you did yourself, with numbers and mistakes.

Three articles you could write from real work:
1. *One control plane for 100+ repositories: why per-seat pricing pushed us to build our own* (DevTools Control Center)
2. *Translating English to Telugu and Tamil with little data: what we tried in LaMaTEPP*
3. *How 194 CI tests changed the way we ship* (Job Galaxy)

Check with Hrud.ai before publishing anything about its internal tools.

On Reddit (r/MachineLearning, r/LocalLLaMA, r/developersIndia): read each group's rules, answer questions first, and share
an article only where it helps the discussion. Posting just the portfolio link is usually removed.

**Fix first:** the Ollama and Job Agent descriptions claim features their repos do not have (`Report.md` §5). More visitors
means more people will check.

### 5. Own domain (optional, paid)

Buy one (for example a `.dev` or `.in`), add it in Vercel → Project → Settings → Domains, then replace
`soligepullaiah.vercel.app` in `index.html`, `public/robots.txt` and `public/sitemap.xml`, and add the new address in Search Console.
