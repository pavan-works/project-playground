/**
 * Tiny event bus for the page guide (the corner mascot).
 *
 * Any component can make the mascot react without importing it:
 *   mascotReact("celebrate", 3600, "Thanks, Asha! I'll reply soon.")
 * Elements can also opt in declaratively with `data-mascot="love"`; the mascot
 * reacts when the cursor comes near them (desktop) or when they are tapped (phones).
 * `data-mascot-reach="0"` means "only while the cursor is on it" (used for big cards).
 */
export type MascotMood =
  | "idle"
  | "love" // near Hire Me / Send message
  | "curious" // near the resume buttons
  | "happy" // near contact links, tapped, hovered
  | "wow" // surprised: project cards, dropped, back from hiding
  | "think" // contact form is sending
  | "listen" // a contact field has focus
  | "celebrate" // contact form sent
  | "confused" // contact form has a problem
  | "worried" // visitor seems to be leaving
  | "dizzy" // tapped too many times, or scrolled very fast
  | "shy" // hovered for a while
  | "held" // being dragged
  | "drowsy" // nobody around for a bit
  | "sleep"; // nobody around for a while

export const MASCOT_EVENT = "mascot:react";

export type MascotReaction = { mood: MascotMood; ms: number; line?: string };

export const mascotReact = (mood: MascotMood, ms = 2400, line?: string) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MascotReaction>(MASCOT_EVENT, { detail: { mood, ms, line } }));
};

/**
 * What the mascot thinks out loud when it perches beside a section label.
 * Keyed by the label text in <SectionLabel>. Keep each line short: it is a nudge, not content.
 */
export const SECTION_LINES: Record<string, string> = {
  Profile: "Hi! This is Pullaiah. I build AI systems end to end.",
  "Work Experience": "My path from CodeForces intern to AI Engineer at Hrud.ai.",
  "The Journey": "My journey from school to production, one stop at a time.",
  "Tech Stack": "The tools I reach for every day.",
  "My Process": "Here's how I take an idea to a shipped system.",
  Portfolio: "Open any project — each one has my full story.",
  Recognition: "Two papers in review — I'm really proud of these.",
  "Core Competencies": "The human side: how I work with people.",
  "Get In Touch": "Leave a note — it comes straight to my inbox.",
};

/** Lines for moments, not sections. Moods without a line stay quiet. */
export const MOOD_LINES: Partial<Record<MascotMood, string>> = {
  love: "Want to work together? Let's talk!",
  curious: "One page, all my highlights.",
  celebrate: "Sent! I'll reply soon.",
  confused: "Hmm, one thing needs a quick fix.",
};

/** Bespoke captions when selecting a Hrud.ai project card in Work Experience. */
export const WORK_PROJECT_LINES: Record<string, string> = {
  "w-devtools": "I built this to cut per-seat costs & manage 100+ repos in one place! 💸",
  "w-galaxy": "My SaaS that streams daily jobs, tracks demand & runs 194 CI tests! 🌍",
  "w-chatbot": "I built a grounded voice & text bot and pre-rendered 26 pages for SEO! 🎙️",
  "w-career": "My counselling bot that maps your profile to an IT path — with rate limits! 🧭",
  "w-ntrview": "Upload an interviewer PDF & practice live with audio + AI feedback! 🎤",
  "w-pulse": "I helped shape v2 from the ground up — new mockups & Supabase schema! ✨",
  "w-xen": "A live client delivery I shipped from email brief to approval in 2 days! ⚡",
};

/** Bespoke captions when opening a Selected Works project or research paper modal. */
export const PORTFOLIO_PROJECT_LINES: Record<string, string> = {
  p1: "Chat offline with your docs — I benchmarked FAISS vs Chroma for speed! 📚",
  p2: "My multi-agent pipeline that hunts, normalizes & ranks jobs for you! 🤖",
  r1: "My Indic translation paper — +5–10 BLEU over mBART for Telugu & Tamil! 🧠",
  r2: "My multimodal lip-sync research — fusing wav2vec2.0 speech with vision! 🎬",
};

/** Small talk for the visitor's own actions. */
export const TALK = {
  taps: [
    "Hi! Glad you stopped by my portfolio.",
    "Hehe, that tickles!",
    "Psst. My Works section is my favourite.",
    "Need my resume? It's at the top right.",
    "Tip: you can drag me anywhere.",
  ],
  flip: "Wheee!",
  dizzy: "Okay, okay. I'm dizzy now.",
  fastScroll: "Whoa! The good parts are right here.",
  leaving: "Leaving already? My resume is one click away.",
  back: "Welcome back! Where were we?",
  copy: "Copied! Good pick.",
  listen: "I'm listening. Take your time.",
  end: "You read it all! Thanks for staying.",
  dropped: "Nice spot. I'll wait here.",
  unpeek: "I'm back!",
  hello: () => {
    const h = new Date().getHours();
    if (h < 5) return "Up late? Same here. Welcome!";
    if (h < 12) return "Good morning! Glad you're here.";
    if (h < 17) return "Good afternoon! Have a look around.";
    if (h < 21) return "Good evening! Glad you stopped by.";
    return "Up late? Same here. Welcome!";
  },
};
