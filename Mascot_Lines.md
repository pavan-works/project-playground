# Byte (Animated Mascot) — Thought Cloud Lines & Triggers

> **Branch:** `feature/animated-mascot`  
> **Commits reviewed:** `2ec2bf1` (*Add animated corner mascot that reacts to visitors*) → `5222016` (*Make the mascot expressive, talkative and playful*) → current working tree.  
> **Source files:** `src/lib/mascot.ts`, `src/components/Mascot.tsx`, `src/components/ContactForm.tsx`, `src/components/SectionLabel.tsx`.

---

## Status in Git History & Recent Updates

- **`2ec2bf1`** introduced the initial corner mascot (eyes-only SVG, no `ThoughtCloud` and no text lines).
- **`5222016`** added `ThoughtCloud`, `SECTION_LINES`, `MOOD_LINES`, `TALK`, and the personalized contact-form celebration line.
- **Current working tree** preserves every Thought Cloud trigger from `5222016`, personalizes all lines into **first-person ("I" / "my")** voice so it feels like Pullaiah is talking directly to the visitor, and fixes several smoothness/latency bottlenecks in `Mascot.tsx`.

### Why some lines can feel "missing" when testing
Several lines only trigger **once per page load** (`once` set), require specific timing thresholds, or cycle on a cooldown:
- `fastScroll`, `leaving`, `listen`, `end`, and `dropped` fire **at most once per visit**.
- `leaving` only fires if the visitor has been on the page **> 15 seconds** and moves the cursor above the top edge (`clientY <= 0`).
- `back` only fires after switching away from the tab for **> 15 seconds**.
- `taps` cycles through 5 lines with a **4-second cooldown** between speech bubbles.
- All speech bubbles are disabled when the mascot is tucked away (`×`) or when `prefers-reduced-motion: reduce` is enabled.

---

## 1. Arrival & Time-of-Day Greetings (`TALK.hello`)

Triggers **350 ms** after scrolling past 60% of the hero (`window.scrollY > window.innerHeight * 0.6`) for the first time, paired with a hop and wave.

| Local Time (`getHours()`) | Thought Cloud Text |
|---|---|
| `00:00 – 04:59` (late night) | `"Up late? Same here. Welcome!"` |
| `05:00 – 11:59` (morning) | `"Good morning! Glad you're here."` |
| `12:00 – 16:59` (afternoon) | `"Good afternoon! Have a look around."` |
| `17:00 – 20:59` (evening) | `"Good evening! Glad you stopped by."` |
| `21:00 – 23:59` (night) | `"Up late? Same here. Welcome!"` |

---

## 2. Section Perch Lines (`SECTION_LINES`)

When scrolling pauses (`180 ms`) and an unseen `<SectionLabel>` (`data-mascot-anchor`) is positioned between `22%` and `62%` of the viewport height, Byte glides above the label, looks down at it for `260 ms`, turns 3/4 toward the reader, and speaks once per section per visit.

| Section | Label (`<SectionLabel>`) | Thought Cloud Text |
|---|---|---|
| `01` | `Profile` | `"Hi! This is Pullaiah. I build AI systems end to end."` |
| `02` | `Work Experience` | `"My path from CodeForces intern to AI Engineer at Hrud.ai."` |
| `03` | `The Journey` | `"My journey from school to production, one stop at a time."` |
| `04` | `Tech Stack` | `"The tools I reach for every day."` |
| `05` | `My Process` | `"Here's how I take an idea to a shipped system."` |
| `06` | `Portfolio` | `"Open any project — each one has my full story."` |
| `07` | `Recognition` | `"Two papers in review — I'm really proud of these."` |
| `08` | `Core Competencies` | `"The human side: how I work with people."` |
| `09` | `Get In Touch` | `"Leave a note — it comes straight to my inbox."` |

---

## 3. Mood & Form Reaction Lines (`MOOD_LINES` & `ContactForm.tsx`)

Triggered by proximity/tap (`data-mascot="..."`) or `mascotReact(...)` events from `ContactForm.tsx` once the mascot is visible (`shown`).

| Mood | Trigger | Thought Cloud Text |
|---|---|---|
| `shy` / `love` | Arrival near Hero portrait (`[data-mascot-portrait]`) or hovering near it on the Hero | `"This is me! 🫣😍"` |
| `love` | Cursor near (or tap on) **Hire Me** (`AnimatedNav.tsx`) or **Send Message** (`ContactForm.tsx`) | `"Want to work together? Let's talk!"` |
| `curious` | Cursor near (or tap on) any **Resume** button (`ResumeModal.tsx`) | `"One page, all my highlights."` |
| `curious` | Opening the **Resume** modal (`ResumeModal.tsx`) | `"Here's my full resume — feel free to preview or download! 📄"` |
| `celebrate` | Clicking **Download** inside the Resume modal | `"Downloaded! Thanks for checking out my resume. ✨"` |
| `happy` | Clicking **Open** inside the Resume modal | `"Opened in a new tab! 📄"` |
| `wow` | Switching to **Projects at Hrud.ai** tab (`WorkExperience.tsx`) | `` `Here are the ${WORK_PROJECTS.length} production systems I built at Hrud.ai! ⚡` `` |
| `curious` | Switching to **Role & Growth at Hrud.ai** tab (`WorkExperience.tsx`) | `"My growth at Hrud.ai — from AI Intern to AI Engineer."` |
| `happy` | Clicking a stage in **My growth at Hrud.ai** (`WorkExperience.tsx`) | `` `${g.label} at Hrud.ai — ${g.summary}` `` |
| `wow` | Selecting **DevTools Control Center** (`w-devtools`) in **Projects at Hrud.ai** | `"I built this to cut per-seat costs & manage 100+ repos in one place! 💸"` |
| `wow` | Selecting **Job Galaxy SaaS & Admin Console** (`w-galaxy`) in **Projects at Hrud.ai** | `"My SaaS that streams daily jobs, tracks demand! 🌍"` |
| `wow` | Selecting **NCPL Website — AI Chatbot** (`w-chatbot`) in **Projects at Hrud.ai** | `"I built a grounded voice & text bot and pre-rendered 26 pages for SEO! 🎙️"` |
| `wow` | Selecting **Career Advisor Bot** (`w-career`) in **Projects at Hrud.ai** | `"My counselling bot that maps your profile to an IT path — with rate limits! 🧭"` |
| `wow` | Selecting **NTRview Log** (`w-ntrview`) in **Projects at Hrud.ai** | `"Upload an interviewer PDF & practice live with audio + AI feedback! 🎤"` |
| `wow` | Selecting **Pulse Celebrations v2** (`w-pulse`) in **Projects at Hrud.ai** | `"I helped shape v2 from the ground up — new mockups & Supabase schema! ✨"` |
| `wow` | Selecting **Xencomedical — Client Project** (`w-xen`) in **Projects at Hrud.ai** | `"A live client delivery I shipped from email brief to approval in 2 days! ⚡"` |
| `wow` | Opening **Ollama LLM Document Assistant** (`p1`) modal | `"Chat offline with your docs — I benchmarked FAISS vs Chroma for speed! 📚"` |
| `wow` | Opening **AI Job Intelligence Agent** (`p2`) modal | `"My multi-agent pipeline that hunts, normalizes & ranks jobs for you! 🤖"` |
| `think` | Opening **LaMaTEPP** (`r1`) research modal | `"My Indic translation paper — +5–10 BLEU over mBART for Telugu & Tamil! 🧠"` |
| `think` | Opening **SyncVerse** (`r2`) research modal | `"My multimodal lip-sync research — fusing wav2vec2.0 speech with vision! 🎬"` |
| `celebrate` | Contact form submitted successfully (`ContactForm.tsx`) — with first name filled | `` `Thanks, ${firstName}! I'll reply soon.` `` |
| `celebrate` | Contact form submitted successfully — fallback if first name is empty (`MOOD_LINES.celebrate`) | `"Sent! I'll reply soon."` |
| `confused` | Contact form validation fails or server returns an error (`ContactForm.tsx`) | `"Hmm, one thing needs a quick fix."` |

---

## 4. Visitor Play & Page-Awareness Lines (`TALK`)

### Clicking / Tapping Byte (`TALK.taps`)
Single taps hop, spawn 2 hearts, and cycle through these 5 lines (with a 4-second cooldown between lines):

1. `"Hi! Glad you stopped by my portfolio."`
2. `"Hehe, that tickles!"`
3. `"Psst. My Works section is my favourite."`
4. `"Need my resume? It's at the top right."`
5. `"Tip: you can drag me anywhere."`

### Other Interactive & Page Events

| Key | Trigger | Frequency | Thought Cloud Text |
|---|---|---|---|
| `flip` | Double-tap Byte (`< 330 ms` apart) — plays somersault + 5 stars | Every double-tap | `"Wheee!"` |
| `dizzy` | 5 rapid taps within `1.6 s` — spiral eyes + orbiting stars | Every 5-tap burst | `"Okay, okay. I'm dizzy now."` |
| `dropped` | Dragging and dropping Byte to a new spot on screen | Once per visit | `"Nice spot. I'll wait here."` |
| `unpeek` | Clicking Byte while tucked away at the bottom edge | Every untuck | `"I'm back!"` |
| `fastScroll` | Scrolling rapidly (`speed > 4.5 px/ms`) while not perched | Once per visit | `"Whoa! The good parts are right here."` |
| `leaving` | Cursor moves above the top of the viewport after `> 15 s` on page | Once per visit | `"Leaving already? My resume is one click away."` |
| `back` | Returning to the tab after being away `> 15 s` | Every long return | `"Welcome back! Where were we?"` |
| `copy` | Copying text (`copy` event) — spawns 3 stars | `10 s` cooldown | `"Copied! Good pick."` |
| `listen` | Focusing an `input` or `textarea` inside `#contact form` | Once per visit | `"I'm listening. Take your time."` |
| `end` | Scrolling to the bottom of the page (`scrollHeight - 24 px`) | Once per visit | `"You read it all! Thanks for staying."` |

---

## 5. Quiet Moods (Visual Reaction Only, No Thought Cloud)

For reference, these moods change Byte's face/body/aura without opening a Thought Cloud:

- **`idle`** — Breathing, blinking (with occasional double-blinks), cursor gaze tracking, and looking around after `9 s` of inactivity.
- **`happy`** — Near contact cards (`data-mascot="happy"`), or hovering Byte.
- **`wow`** — Hovering/tapping project cards (`data-mascot="wow"` with `data-mascot-reach="0"`).
- **`think`** — Contact form is currently sending (`status === "sending"`).
- **`shy`** — Hovering Byte continuously for `2.6 s`.
- **`held`** — While dragging Byte.
- **`drowsy`** — After `20 s` of no pointer/scroll/keyboard activity.
- **`sleep`** — After `30 s` of inactivity (or when Byte first arrives before waking).
