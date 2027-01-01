# Solige Pullaiah — AI Portfolio 2026

A single-page, animation-heavy personal portfolio site for **Solige Pullaiah** (alias *Puli Pavan*; the website display name is **Solige Pullaiah**), an AI Engineer based in Hyderabad, India. The site is built as a modern "AI/neural" themed landing page showcasing profile info, career journey, tech stack, engineering projects, and research publications.

Live site: [https://soligepullaiah.vercel.app/](https://soligepullaiah.vercel.app/)  
Live editor: [AI Studio project](https://ai.studio/apps/6a11c31a-ba6a-49e2-b5f5-d35f0bd7e0d5)

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Page Sections](#page-sections)
- [Content Model](#content-model)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Configuration Notes](#configuration-notes)
- [Deployment & Integrations](#deployment--integrations)
- [Design Assets](#design-assets)
- [Editing Content](#editing-content)

---

## Overview

This repository (`project-playground`) contains a **React 19 + TypeScript + Vite** single-page application. It renders one scrollable landing page (`PortfolioLanding` in [src/App.tsx](src/App.tsx)) composed of stitched-together sections — a hero, an about/profile block, a career "journey" whose photo and heading stay in place while the stops scroll, a tech-stack/tools grid, a projects & research-papers showcase with detail modals, a code-snippet flourish, and a contact section — all wrapped in a custom animated navigation bar.

The app was originally scaffolded via **Google AI Studio** (see [metadata.json](metadata.json) and [README's original AI Studio instructions](#configuration-notes)) and is also connected to **[Lovable](https://lovable.dev)** for git-synced visual editing (see [AGENTS.md](AGENTS.md)).

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) |
| Build Tool | [Vite 6](https://vitejs.dev/) (`@vitejs/plugin-react`) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) (via `@tailwindcss/vite`) |
| Animation | [Motion](https://motion.dev/) (`motion/react`, the successor to Framer Motion) |
| Icons | [lucide-react](https://lucide.dev/) |
| 3D project scenes | [Three.js](https://threejs.org/), loaded only when a project comes near the screen (`@react-three/fiber` and `drei` are installed but unused) |
| AI/Server (available, optional) | [`@google/genai`](https://www.npmjs.com/package/@google/genai) (Gemini API client), `express`, `dotenv` |
| Package manager | [Bun](https://bun.sh/) (`bun.lock`, `bunfig.toml`) — npm also works |
| Linting/Type-checking | `tsc --noEmit`, ESLint (`eslint.config.js`), Prettier (`.prettierrc`) |

> Note: `express`, `@google/genai`, and the react-three packages are present as dependencies but are not currently wired into the rendered page — they represent available capabilities (e.g. a future backend) rather than active features.

## Project Structure

```
project-playground/
├── index.html                  # Vite entry HTML
├── metadata.json                # AI Studio app metadata (name, description)
├── package.json                  # Scripts & dependencies
├── vite.config.ts                # Vite + Tailwind + React config (+ dev-only /api/contact route)
├── api/contact.ts                # Vercel serverless function: contact form → email via Resend
├── vite.static-content.ts        # Build step: writes the page text into index.html for crawlers without JavaScript
├── vercel.json                   # Vercel: old resume link redirect, security headers, long caching for /assets
├── tests/                        # `npm test` and friends: see tests/README.md
├── Launch_Checklist.md           # Search Console, analytics, backlinks: what is done and what the owner must do
├── public/                       # Resume PDF, favicons, og-image, robots.txt, sitemap.xml
├── tsconfig.json                 # TypeScript config
├── components.json               # shadcn/ui-style component config
├── .env.example                  # Env template (contact form: RESEND_API_KEY, CONTACT_TO, CONTACT_FROM; legacy Gemini/App URL)
├── AGENTS.md                     # Notes about the Lovable git-sync integration
├── about_me.md                   # Source-of-truth notes for personal/profile content (display name, GitHub, photo confirmed)
├── portfolio.md                  # Consolidated master doc: what is built, pending work, how-tos
├── Report.md                     # Recruiter-style audit of the site (2026-10-11) + progress update
├── Contact_Form_Plan.md          # Contact delivery plan (Vercel function + Resend) — live
├── Mascot_Plan.md                # Animated mascot plan (built on the `feature/animated-mascot` branch, not in `main`)
├── Resume-pullaiah.md            # Resume reference material
├── Ravindra_portfolio.md         # Additional portfolio reference notes
├── 21st_dev.md                   # 21st.dev research: chosen components/themes/icons, rejected list, secure API-key use, link collection
├── src/
│   ├── main.tsx                  # React root / app bootstrap
│   ├── App.tsx                   # All page sections + PortfolioLanding (default export)
│   ├── data.ts                   # PORTFOLIO_DATA, JOURNEY, JOURNEY_QUOTE (all site content)
│   ├── index.css                 # Global styles, Tailwind layer, CSS custom properties/theme
│   ├── vite-env.d.ts              # Vite/TS ambient types
│   ├── components/
│   │   ├── AnimatedNav.tsx        # Floating pill nav + top-right "Hire Me" button
│   │   ├── JourneyScroll.tsx      # Journey: pinned photo, stops scroll beside it
│   │   ├── SectionLabel.tsx       # Numbered section labels ("line" / "pill" designs, ?labels= preview)
│   │   ├── ResumeModal.tsx        # Resume preview + download modal and ResumeButton
│   │   ├── Skillset.tsx           # "My Skillset" spotlight cards + marquee
│   │   ├── Process.tsx            # "My Process" with lens switcher
│   │   ├── WorkExperience.tsx     # Hrud.ai role + project cards (with animated visuals)
│   │   ├── ProjectVisual.tsx      # 11 animated SVG project visuals (Works + Work Experience)
│   │   ├── SoftSkillsAchievements.tsx  # Achievements + Professional Soft Skills
│   │   ├── ChannelLogo.tsx        # Gmail, WhatsApp, SMS and phone logos for the contact section
│   │   └── ContactForm.tsx        # Email form -> /api/contact (Resend), or WhatsApp / SMS / call
│   ├── hooks/
│   │   └── use-mobile.tsx         # Responsive/viewport detection hook
│   ├── lib/
│   │   ├── analytics.ts           # Visitor events → Google Tag Manager → GA4
│   │   ├── error-capture.ts       # Runtime error capture utility
│   │   ├── error-page.ts          # Fallback error UI
│   │   └── lovable-error-reporting.ts  # Error reporting hook for the Lovable platform
│   └── assets/                    # Portrait (portrait-smile.webp = hero photo; .png = source), journey, project images, logos/
└── stitch_modern_glow_portfolio/  # Design reference material: exported mockup images,
                                    # extracted Behance case-study text, and layout variants
                                    # used as visual inspiration (not part of the built app)
```

## Page Sections

The page (`PortfolioLanding` in [src/App.tsx](src/App.tsx)) renders, top to bottom:

1. **Loading screen** — an animated "Portfolio" logo/title reveal with the name, shown for ~2 seconds on load (kept by owner request).
2. **`AnimatedNav`** — floating pill navigation that collapses on scroll into a menu button (works by keyboard too), plus a **Hire Me** button fixed at the top right (links to `#contact`; on phones it appears once the menu collapses).
3. **`Hero`** (`#home`) — full-height intro with a large "AI Engineer & Applied Researcher" headline behind the smiling portrait (on landscape screens "& Applied" and "Researcher" sit either side of the head; the second line is outlined on every screen size), location, and a bottom row **"Worked at** Hrud.ai · CodeForces" / **"Built with** OpenAI · Hugging Face · Supabase".
4. **`About`** (`#about`) — profile summary, key stats, an "Identity" panel and 4 focus-area cards (RAG & Retrieval, Agentic Systems, Applied Research, Production ML).
5. **`WorkExperience`** (`#experience`) — "Shipped at Hrud.ai": the AI Engineer role card, seven project cards (DevTools Control Center first, Job Galaxy, NCPL chatbot, Career Advisor Bot, NTRview Log, Pulse Celebrations v2, Xencomedical), each with an **animated visual**, plus a CodeForces strip.
6. **`Experience`** (`#journey`) — "The Journey": quote, then `JourneyScroll`: on large screens the heading and photo stay pinned while the 6 stops scroll beside them, one to a screen (on phones only the photo is pinned, with the words passing under it). When a stop becomes current its photo rises all the way over the last, so it is never left half shown. The line on the photo is the loss curve from the quote, drawn stop by stop. Reduced motion swaps photos without the wipe.
7. **`Expertise`** (`#expertise`) — **My Skillset** (`Skillset`: AI & ML, Languages, Databases, Cloud & DevOps as spotlight cards with "where I used it", plus a skills marquee) followed by the logo grids "Tools & Platforms" / "APIs & AI Tools".
8. **`Process`** (`#process`) — "My Process": six steps (Understand the Problem → Plan the Architecture → Check What Already Exists → Design → Build & Evaluate → Deploy & Improve) with a lens switcher (Research Paper · ML/DL/NLP · RAG · Agents) and a feedback-loop callout.
9. **`Works`** (`#works`) — "Selected Works": Engineering Projects and Research Publications as `ProjectCard`s with animated visuals (RAG pipeline, job-search agent, English→Telugu/Tamil translation, speech→lip-sync). Opening one shows a full-width animation, details, and floating **Back to Works** / close buttons (clicking the empty area also closes).
10. **`Achievements`** (`#achievements`) and **`SoftSkills`** (`#soft-skills`) — built only from facts in the resume.
11. **`CodeSnippet`** — a code window titled `solige_pullaiah.py`: a short, runnable Python class about the person, not projects: his beliefs, beside its output, the lesson each stage of life taught him. Drawn from the owner's own notes; set in JetBrains Mono (`font-code`). Edit `PROFILE_CODE` and `PROFILE_OUTPUT` together.
12. **`Contact`** (`#contact`) — Mail / LinkedIn / GitHub cards plus the **`ContactForm`**: first/last name, email-or-phone, message and consent. Sending posts to **`/api/contact`** ([api/contact.ts](api/contact.ts), a Vercel serverless function) which validates it, blocks bots and emails it to the owner through **Resend**; if delivery fails the form offers SMS / WhatsApp / email / copy instead. Side panel: Text, WhatsApp, Call, Email.
13. **`Footer`** — logo, navigation/social links (GitHub → `github.com/puli-pro`), and an "Available" status badge.

**Section labels.** Every section has a numbered label above its heading, in page order: 01 / Profile · 02 / Work Experience · 03 / The Journey · 04 / Tech Stack · 05 / My Process · 06 / Portfolio · 07 / Recognition · 08 / Core Competencies · 09 / Get In Touch. All of them come from one component, [src/components/SectionLabel.tsx](src/components/SectionLabel.tsx), which has two designs:
- `"line"` (current default) — short cyan line + cyan uppercase text, always on the left;
- `"pill"` — rounded pill with a pulsing cyan dot and white text, aligned with its heading.

Change `SECTION_LABEL_STYLE` in that file to switch the whole site, or preview either design without editing code by adding `?labels=line` or `?labels=pill` to the URL.

## Content Model

All editable site content lives in **[src/data.ts](src/data.ts)** — this is the single place to update to change what the site displays:

- `SKILLSET`, `PROCESS_STEPS` / `PROCESS_LENSES`, `WORK_PROJECTS`, `SOFT_SKILLS`, `ACHIEVEMENTS` and `CONTACT_PHONE` — content for the newer sections (Skillset, Process, Work Experience, Soft Skills, Achievements, Contact).
- `PORTFOLIO_DATA` — name, alias, role, location, summary, `techStack[]`, `aiTools[]`, `experience[]`, `projects[]`, and `researchPapers[]` (the latter two share the `Project` interface: title, category, image, tags, subtitle, year, role, overview, highlights, tech, metrics, github/paperUrl links).
- `JOURNEY` — an array of `JourneyStop` objects (education/work/research milestones) driving the Experience/timeline section, each with a period, title, place, kind, caption, description, optional marker/badge, and an imported image.
- `JOURNEY_QUOTE` — the pull-quote shown next to the journey timeline.

A consolidated status document (what is built, pending work, design plan, how-tos) lives in [portfolio.md](portfolio.md). Background/reference material used to compile this content lives in [about_me.md](about_me.md) (marked as the source of truth for personal info), [Resume-pullaiah.md](Resume-pullaiah.md), and [Ravindra_portfolio.md](Ravindra_portfolio.md).

## Getting Started

**Prerequisites:** Node.js (or [Bun](https://bun.sh/), which this repo is configured to use via `bun.lock`/`bunfig.toml`).

```bash
# Install dependencies
bun install
# or: npm install

# (Optional) set your Gemini API key if you plan to use @google/genai features
cp .env.example .env.local
# then edit .env.local and set GEMINI_API_KEY

# Start the dev server (http://localhost:3000)
bun run dev
# or: npm run dev
```

## Available Scripts

Defined in [package.json](package.json):

| Script | Description |
|---|---|
| `dev` | Starts Vite dev server on port `3000`, reachable from this computer only |
| `dev:phone` | Same, but open to your Wi-Fi network (`0.0.0.0`) so you can test on a phone. Use it on a network you trust |
| `test` | Types, SEO and crawlers, speed limits, analytics, contact form, screen sizes, 3D scenes. More commands in [tests/README.md](tests/README.md) |
| `test:live` · `test:lighthouse` · `test:pagespeed` | The published site · Lighthouse scores · PageSpeed Insights |
| `build` | Production build (`vite build`) |
| `build:dev` | Build in development mode |
| `preview` | Preview a production build locally |
| `lint` | Type-checks the project with `tsc --noEmit` |
| `clean` | Removes `dist/` and `server.js` |

## Configuration Notes

- **Path alias:** `@` is aliased to the project root in [vite.config.ts](vite.config.ts).
- **HMR/watch toggle:** Hot Module Reload and file watching are disabled when the `DISABLE_HMR` env var is `"true"` — this is used by the AI Studio agent environment to avoid flicker during automated edits; leave it unset for normal local development.
- **Environment variables** ([.env.example](.env.example)):
  - `GEMINI_API_KEY` — used for calls to the Gemini API via `@google/genai`, if/when server-side AI features are added.
  - `APP_URL` — the hosted URL of the app, auto-injected by AI Studio's Cloud Run deployment.
  - `RESEND_API_KEY`, `CONTACT_TO`, optional `CONTACT_FROM` — used by the contact form's serverless function. Set them in **Vercel → Project → Settings → Environment Variables**; for local testing put them in `.env.local` (git-ignored) and `npm run dev` serves `/api/contact` too. Without them the form shows a clear "not set up yet" error plus the direct-contact links.
- **Links to a section** (`/#contact`, `/#works` …): the page mounts after the 2-second splash, so `PortfolioLanding` does the jump itself once the sections exist.
- **Two lockfiles:** `package-lock.json` (npm) and `bun.lock` (Bun) are both tracked. Security updates of 2026-12-28 are in `package-lock.json` only; run `bun install` / `bun update vite` before using Bun.
- **Styling/theme:** Tailwind CSS 4 is configured through the Vite plugin (no separate `tailwind.config.js`); design tokens (colors like `--gold`, `--indigo`, `--emerald`, `--bg`, `--rv-muted`, `--rv-card`, fonts) are defined as CSS custom properties in [src/index.css](src/index.css) and consumed throughout [src/App.tsx](src/App.tsx).

## Deployment & Integrations

- **Google AI Studio** — the project was created/managed there; `metadata.json` declares the app name/description and enables `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.
- **Lovable** — the repository is connected to [Lovable](https://lovable.dev) for visual/AI-assisted editing that syncs via git. Per [AGENTS.md](AGENTS.md): **avoid force-pushing or rewriting published history** on the connected branch, since that can break the sync and lose project history on Lovable's side. Related error-reporting integration lives in [src/lib/lovable-error-reporting.ts](src/lib/lovable-error-reporting.ts).
- **Contact form delivery** — live since 2026-10-16: `RESEND_API_KEY` and `CONTACT_TO` are set in Vercel and a real test message was delivered.
- **Analytics** — Google Tag Manager (`GTM-TL89NBZ2` in [index.html](index.html)) forwards the events in [src/lib/analytics.ts](src/lib/analytics.ts) (resume open/download, contact sent, Hire Me, case studies, social links) to GA4. The site's own events carry no names, emails or message text; see [Launch_Checklist.md](Launch_Checklist.md) step 2 for a Google setting to turn off.
- **Text for crawlers** — React draws the page, so [vite.static-content.ts](vite.static-content.ts) also writes the main facts from `src/data.ts` into the HTML. React replaces it at start; visitors never see it.
- **SEO files** — [public/robots.txt](public/robots.txt) and [public/sitemap.xml](public/sitemap.xml). [vercel.json](vercel.json) sends the old `/Solige_Pullaiah_Resume_AI.pdf` link to the current resume.

## Design Assets

The [stitch_modern_glow_portfolio/](stitch_modern_glow_portfolio/) directory holds **design reference material only** — exported mockup screenshots, alternate hero/gallery/project-detail layout variants, and text extracted from a Behance graphic-design case study — used as visual inspiration while building the UI. Nothing in that folder is imported or built by the app itself.

## Editing Content

To personalize or update the portfolio:

1. **Profile, stats, tech stack, projects, research papers, journey timeline** → edit [src/data.ts](src/data.ts).
2. **Images** → add/replace files in [src/assets/](src/assets/) and update the corresponding `import`s in `data.ts` / `App.tsx`.
3. **Section layout, copy, or styling** → edit the relevant section component in [src/App.tsx](src/App.tsx) (e.g. `Hero`, `About`, `Contact`) or the shared color/typography tokens in [src/index.css](src/index.css).
4. **Navigation** → edit [src/components/AnimatedNav.tsx](src/components/AnimatedNav.tsx).
5. **Section labels** (numbering / line vs pill design) → edit [src/components/SectionLabel.tsx](src/components/SectionLabel.tsx) and the `<SectionLabel n=… text=… />` calls in each section.
6. **Journey photo panel** → edit [src/components/JourneyScroll.tsx](src/components/JourneyScroll.tsx).
7. **3D project scenes** → one function per project in [src/three/scenes.ts](src/three/scenes.ts), shapes and materials in [kit.ts](src/three/kit.ts), SyncVerse's speaking face and its sentences in [mouth.ts](src/three/mouth.ts), light and camera in [stage.ts](src/three/stage.ts). The flat SVG version in [ProjectVisual.tsx](src/components/ProjectVisual.tsx) shows where WebGL is missing.
