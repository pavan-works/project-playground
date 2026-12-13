/**
 * Tiny event bus for the corner mascot.
 *
 * Any component can make the mascot react without importing it:
 *   mascotReact("celebrate")
 * Elements can also opt in declaratively with `data-mascot="love"`; the mascot
 * reacts when the cursor comes near them (desktop) or when they are tapped (phones).
 */
export type MascotMood =
  | "idle"
  | "love" // near Hire Me / Send message
  | "curious" // near the resume buttons
  | "happy" // near contact links, hovering the mascot
  | "think" // contact form is sending
  | "celebrate" // contact form sent
  | "confused" // contact form has a problem
  | "sleep"; // nobody around for a while

export const MASCOT_EVENT = "mascot:react";

export type MascotReaction = { mood: MascotMood; ms: number };

export const mascotReact = (mood: MascotMood, ms = 2400) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MascotReaction>(MASCOT_EVENT, { detail: { mood, ms } }));
};
