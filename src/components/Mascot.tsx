import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useSpring } from "motion/react";
import { MASCOT_EVENT, type MascotMood, type MascotReaction } from "../lib/mascot";

/**
 * "Byte" — a small hand-drawn SVG companion that sits in the bottom-left corner.
 * Eyes only, no mouth: all personality comes from the eyes and the body's motion.
 * It follows the cursor with its eyes, falls in love near Hire Me, reads near the
 * resume, cheers when the contact form is sent and dozes off when nobody is around.
 * Decorative only (aria-hidden); reduced-motion visitors get a still face.
 */

const NEAR_PX = 80; // how close the cursor must get to a [data-mascot] element
const SLEEP_AFTER_MS = 30_000;
const INK = "#062a33"; // deep teal-black: softer than pure black against the cyan body
const ROSE = "#fb7185";

const EYE_L = 47;
const EYE_R = 73;
const EYE_Y = 68;

const HEART = "M0,5 C-7,0 -6.5,-6 -3,-6 C-1.3,-6 -0.3,-5 0,-3.8 C0.3,-5 1.3,-6 3,-6 C6.5,-6 7,0 0,5Z";

const swap = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6 },
  transition: { duration: 0.16 },
};

const Eyes = ({ mood, blink }: { mood: MascotMood; blink: boolean }) => {
  const at = (x: number) => ({ transform: `translate(${x}px, ${EYE_Y}px)` });
  const fill = { style: { transformBox: "fill-box" as const, transformOrigin: "center" } };

  switch (mood) {
    case "love":
      return (
        <motion.g key="love" {...swap}>
          {[EYE_L, EYE_R].map((x) => (
            <g key={x} style={at(x)}>
              <motion.path
                d={HEART}
                fill={ROSE}
                {...fill}
                animate={{ scale: [1.25, 1.5, 1.25] }}
                transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
              />
            </g>
          ))}
        </motion.g>
      );
    case "happy":
    case "celebrate":
      return (
        <motion.g key="happy" {...swap}>
          {[EYE_L, EYE_R].map((x) => (
            <path
              key={x}
              d="M-5.5 2.5 Q0 -5.5 5.5 2.5"
              style={at(x)}
              fill="none"
              stroke={INK}
              strokeWidth={3.4}
              strokeLinecap="round"
            />
          ))}
        </motion.g>
      );
    case "sleep":
      return (
        <motion.g key="sleep" {...swap}>
          {[EYE_L, EYE_R].map((x) => (
            <path
              key={x}
              d="M-5 0 Q0 3.5 5 0"
              style={at(x)}
              fill="none"
              stroke={INK}
              strokeWidth={3}
              strokeLinecap="round"
            />
          ))}
        </motion.g>
      );
    case "confused":
      return (
        <motion.g key="confused" {...swap}>
          <circle cx={EYE_L} cy={EYE_Y + 1} r={3.4} fill={INK} />
          <ellipse cx={EYE_R} cy={EYE_Y - 1} rx={5} ry={7.6} fill={INK} />
        </motion.g>
      );
    case "curious":
      return (
        <motion.g key="curious" {...swap}>
          {[EYE_L, EYE_R].map((x) => (
            <g key={x}>
              <motion.ellipse
                cx={x}
                cy={EYE_Y}
                rx={6.2}
                ry={8}
                fill={INK}
                {...fill}
                animate={{ scaleY: blink ? 0.1 : 1 }}
                transition={{ duration: 0.08 }}
              />
              {!blink && <circle cx={x + 2} cy={EYE_Y - 3} r={1.8} fill="#fff" />}
            </g>
          ))}
        </motion.g>
      );
    default: {
      // idle and think share the plain bean eyes; think just looks up and away
      const dx = mood === "think" ? 3 : 0;
      const dy = mood === "think" ? -3.5 : 0;
      return (
        <motion.g key="idle" {...swap}>
          {[EYE_L, EYE_R].map((x) => (
            <motion.ellipse
              key={x}
              cx={x + dx}
              cy={EYE_Y + dy}
              rx={4.6}
              ry={7}
              fill={INK}
              {...fill}
              animate={{ scaleY: blink ? 0.1 : 1 }}
              transition={{ duration: 0.08 }}
            />
          ))}
        </motion.g>
      );
    }
  }
};

/** Little things that float off the head: hearts, z's, a question mark, sparks. */
const Extras = ({ mood }: { mood: MascotMood }) => {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 0 },
    animate: { opacity: [0, 1, 0], y: -16 },
    transition: { duration: 1.6, delay, repeat: Infinity, repeatDelay: 0.3, ease: "easeOut" as const },
  });

  if (mood === "love")
    return (
      <g>
        <g transform="translate(92 34) scale(0.7)"><motion.path d={HEART} fill={ROSE} {...rise(0)} /></g>
        <g transform="translate(102 46) scale(0.5)"><motion.path d={HEART} fill={ROSE} {...rise(0.8)} /></g>
      </g>
    );
  if (mood === "sleep")
    return (
      <g fill="#e8ebf0" fontFamily="Space Grotesk, monospace" fontWeight={600}>
        <g transform="translate(90 36)"><motion.text fontSize={12} {...rise(0)}>z</motion.text></g>
        <g transform="translate(100 26)"><motion.text fontSize={9} {...rise(0.9)}>z</motion.text></g>
      </g>
    );
  if (mood === "confused")
    return (
      <g transform="translate(90 36)">
      <motion.text
        fontSize={18}
        fontWeight={700}
        fill="#fbbf24"
        fontFamily="Syne, sans-serif"
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0, rotate: [0, 10, -6, 0] }}
        transition={{ duration: 0.6 }}
      >
        ?
      </motion.text>
      </g>
    );
  if (mood === "celebrate")
    return (
      <g>
        {[
          { x: 18, y: 30, c: "#22d3ee" },
          { x: 100, y: 28, c: ROSE },
          { x: 30, y: 14, c: "#10b981" },
          { x: 88, y: 12, c: "#818cf8" },
          { x: 60, y: 6, c: "#fbbf24" },
        ].map((s, i) => (
          <motion.path
            key={i}
            d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z"
            fill={s.c}
            initial={{ x: 60, y: 50, scale: 0, opacity: 0 }}
            animate={{ x: s.x, y: s.y, scale: [0, 1.2, 0.9], opacity: [0, 1, 0] }}
            transition={{ duration: 1.1, delay: i * 0.05, repeat: Infinity, repeatDelay: 0.4 }}
          />
        ))}
      </g>
    );
  return null;
};

const bodyMotion: Record<MascotMood, object> = {
  idle: { y: [0, -2.5, 0], rotate: 0, scale: 1, transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } },
  sleep: { y: 2, rotate: -4, scale: [1, 1.03, 1], transition: { duration: 3, repeat: Infinity, ease: "easeInOut" } },
  love: { y: [0, -4, 0], rotate: [0, -3, 3, 0], scale: 1.04, transition: { duration: 1.2, repeat: Infinity } },
  happy: { y: [0, -3, 0], rotate: 0, scale: 1.02, transition: { duration: 0.6, repeat: Infinity } },
  curious: { y: -2, rotate: 6, scale: 1.04, transition: { type: "spring", stiffness: 260, damping: 14 } },
  think: { y: 0, rotate: [-3, 3, -3], scale: 1, transition: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } },
  celebrate: { y: [0, -14, 0], rotate: [0, -8, 8, 0], scale: [1, 0.92, 1.06, 1], transition: { duration: 0.7, repeat: Infinity } },
  confused: { y: 0, rotate: -9, scale: 1, transition: { type: "spring", stiffness: 300, damping: 10 } },
};

export const Mascot = () => {
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<MascotMood | null>(null);
  const [event, setEvent] = useState<MascotMood | null>(null);
  const [asleep, setAsleep] = useState(true); // starts asleep, wakes right after the loader
  const [hover, setHover] = useState(false);
  const [blink, setBlink] = useState(false);
  // every corner of the hero carries text, so the mascot arrives only once the hero is scrolled past
  const [shown, setShown] = useState(false);
  const woke = useRef(false); // until its first wake-up, activity should not skip the yawn

  // pupils drift towards the cursor
  const lookX = useSpring(0, { stiffness: 120, damping: 14 });
  const lookY = useSpring(0, { stiffness: 120, damping: 14 });

  const mood: MascotMood = reduce ? "idle" : event ?? near ?? (hover ? "happy" : asleep ? "sleep" : "idle");

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // it pops up asleep and wakes a moment after arriving
  useEffect(() => {
    if (reduce || !shown) return;
    const t = setTimeout(() => {
      woke.current = true;
      setAsleep(false);
    }, 900);
    return () => clearTimeout(t);
  }, [reduce, shown]);

  // blinking
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        t = setTimeout(() => {
          setBlink(false);
          loop();
        }, 130);
      }, 2600 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  // reactions sent from other components (contact form etc.)
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const onReact = (e: Event) => {
      const { mood: m, ms } = (e as CustomEvent<MascotReaction>).detail;
      clearTimeout(t);
      setAsleep(false);
      setEvent(m === "idle" ? null : m);
      if (m !== "idle") t = setTimeout(() => setEvent(null), ms);
    };
    window.addEventListener(MASCOT_EVENT, onReact);
    return () => {
      window.removeEventListener(MASCOT_EVENT, onReact);
      clearTimeout(t);
    };
  }, [reduce]);

  // cursor: eye tracking, proximity to [data-mascot] elements, idle → sleep
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    let px = -1;
    let py = -1;
    let sleepT: ReturnType<typeof setTimeout>;
    let tapT: ReturnType<typeof setTimeout>;

    const activity = () => {
      if (woke.current) setAsleep(false);
      clearTimeout(sleepT);
      sleepT = setTimeout(() => setAsleep(true), SLEEP_AFTER_MS);
    };

    const check = () => {
      raf = 0;
      if (px < 0) return;
      const box = boxRef.current?.getBoundingClientRect();
      if (box) {
        const dx = px - (box.left + box.width / 2);
        const dy = py - (box.top + box.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, d / 240);
        lookX.set((dx / d) * 3.2 * pull);
        lookY.set((dy / d) * 2.4 * pull);
      }
      let best: { mood: MascotMood; d: number } | null = null;
      document.querySelectorAll<HTMLElement>("[data-mascot]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return; // hidden at this breakpoint
        const ddx = Math.max(r.left - px, 0, px - r.right);
        const ddy = Math.max(r.top - py, 0, py - r.bottom);
        const d = Math.hypot(ddx, ddy);
        if (d <= NEAR_PX && (!best || d < best.d)) best = { mood: el.dataset.mascot as MascotMood, d };
      });
      setNear(best ? (best as { mood: MascotMood }).mood : null);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };

    const onMove = (e: PointerEvent) => {
      activity();
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      schedule();
    };
    // phones have no hover: a tap on a [data-mascot] element plays its mood briefly
    const onDown = (e: PointerEvent) => {
      activity();
      if (e.pointerType !== "touch") return;
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-mascot]");
      if (!el) return;
      clearTimeout(tapT);
      setNear(el.dataset.mascot as MascotMood);
      tapT = setTimeout(() => setNear(null), 1800);
    };
    const onScroll = () => {
      activity();
      schedule();
    };
    const onLeave = () => {
      px = -1;
      setNear(null);
      lookX.set(0);
      lookY.set(0);
    };

    activity();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", activity);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(sleepT);
      clearTimeout(tapT);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", activity);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, lookX, lookY]);

  const eyesFollow = mood === "idle" || mood === "curious" || mood === "love";

  return (
    <motion.div
      ref={boxRef}
      aria-hidden="true"
      initial={false}
      animate={shown ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 28, scale: 0.7 }}
      transition={{ type: "spring", stiffness: 220, damping: 18 }}
      style={{ pointerEvents: shown ? "auto" : "none" }}
      onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onClick={() => {
        if (reduce) return;
        setEvent("celebrate");
        setTimeout(() => setEvent(null), 1400);
      }}
      className="fixed bottom-3 left-2 z-[60] h-11 w-11 cursor-pointer select-none md:bottom-5 md:left-5 md:h-16 md:w-16"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="mascot-body" cx="38%" cy="30%" r="78%">
            <stop offset="0%" stopColor="#cffafe" />
            <stop offset="38%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0e7490" />
          </radialGradient>
          <radialGradient id="mascot-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ground shadow */}
        <motion.ellipse
          cx={60}
          cy={110}
          rx={26}
          ry={4}
          fill="#000"
          opacity={0.55}
          animate={{ scaleX: mood === "celebrate" ? [1, 0.7, 1] : [1, 0.94, 1] }}
          transition={{ duration: mood === "celebrate" ? 0.7 : 3.2, repeat: Infinity }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />

        <motion.g
          animate={reduce ? undefined : (bodyMotion[mood] as never)}
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        >
          <circle cx={60} cy={68} r={48} fill="url(#mascot-glow)" />

          {/* antenna — the "AI" signal; pulses emerald while thinking */}
          <path d="M60 36 C60 28 64 24 66 20" fill="none" stroke="#0e7490" strokeWidth={3} strokeLinecap="round" />
          <motion.circle
            cx={66}
            cy={18}
            r={4}
            fill={mood === "think" ? "#10b981" : mood === "love" ? ROSE : "#67e8f9"}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            animate={mood === "think" ? { scale: [1, 1.4, 1] } : { scale: 1 }}
            transition={{ duration: 0.8, repeat: mood === "think" ? Infinity : 0 }}
          />

          {/* body: a soft bean */}
          <path
            d="M60 36 C86 36 98 52 98 72 C98 92 82 104 60 104 C38 104 22 92 22 72 C22 52 34 36 60 36Z"
            fill="url(#mascot-body)"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth={1}
          />
          {/* glossy highlight */}
          <ellipse cx={44} cy={50} rx={9} ry={5} fill="#fff" opacity={0.45} transform="rotate(-24 44 50)" />

          {/* blush when smitten or pleased */}
          <AnimatePresence>
            {(mood === "love" || mood === "happy" || mood === "celebrate") && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} exit={{ opacity: 0 }}>
                <ellipse cx={37} cy={80} rx={6} ry={3.2} fill={ROSE} />
                <ellipse cx={83} cy={80} rx={6} ry={3.2} fill={ROSE} />
              </motion.g>
            )}
          </AnimatePresence>

          <motion.g style={eyesFollow ? { x: lookX, y: lookY } : { x: 0, y: 0 }}>
            <AnimatePresence mode="wait" initial={false}>
              <Eyes key={mood} mood={mood} blink={blink} />
            </AnimatePresence>
          </motion.g>
        </motion.g>

        {!reduce && <Extras mood={mood} />}
      </svg>
    </motion.div>
  );
};
