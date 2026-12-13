/**
 * Tiny event bus for the page guide (the corner mascot).
 *
 * Any component can make the mascot react without importing it:
 *   mascotReact("celebrate", 3600, "Thanks, Asha! He'll reply soon.")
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
  Profile: "Hi! This is Pullaiah. He builds AI systems end to end.",
  "Work Experience": "From intern at CodeForces to AI Engineer at Hrud.ai.",
  "The Journey": "School to production, one stop at a time.",
  "Tech Stack": "The tools he reaches for every day.",
  "My Process": "This is how an idea becomes a shipped system.",
  Portfolio: "Open any project. Each one has the full story.",
  Recognition: "Two papers in review. He's proud of these.",
  "Core Competencies": "The human side: how he works with people.",
  "Get In Touch": "Leave a note. It goes straight to his inbox.",
};

/** Lines for moments, not sections. Moods without a line stay quiet. */
export const MOOD_LINES: Partial<Record<MascotMood, string>> = {
  love: "Hire him? Yes, please!",
  curious: "One page, all the highlights.",
  celebrate: "Sent! He'll reply soon.",
  confused: "Hmm, one thing needs a fix.",
};

/** Small talk for the visitor's own actions. */
export const TALK = {
  taps: [
    "Hi! I'm Byte, his page guide.",
    "Hehe, that tickles.",
    "Psst. The Works section is my favourite.",
    "Need the resume? It's at the top right.",
    "Tip: you can drag me anywhere.",
  ],
  flip: "Wheee!",
  dizzy: "Okay, okay. I'm dizzy now.",
  fastScroll: "Whoa! The good parts are right here.",
  leaving: "Leaving already? His resume is one click away.",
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
