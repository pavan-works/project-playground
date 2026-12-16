import { useEffect, useMemo, useRef, useState, type JSX, type PointerEvent as ReactPointerEvent } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  MASCOT_EVENT,
  MOOD_LINES,
  SECTION_LINES,
  TALK,
  type MascotMood,
  type MascotReaction,
} from "../lib/mascot";

/**
 * Byte — the page guide. A hand-drawn SVG companion with a face that actually acts:
 * glossy eyes with catch-lights, brows, a mouth that moves while it talks, little arms
 * and squash-and-stretch. It follows the cursor, perches above each section label and
 * thinks out loud, reacts to the contact form, and answers the visitor's own play:
 * tap (hop + hearts), double-tap (flip), many taps (dizzy), drag (carry it anywhere),
 * fast scrolling, leaving the tab and coming back, copying text, reaching the end.
 * It never sits on content uninvited and can be tucked away with its × button.
 */

const INK = "#062a33"; // deep teal-black: softer than pure black against the cyan body
const ROSE = "#fb7185";
const CLOUD = "#e9fbff";
const TYPE_MS = 22;
const NEAR_PX = 80;
const LOOK_AROUND_MS = 9_000;
const DROWSY_AFTER_MS = 20_000;
const SLEEP_AFTER_MS = 30_000;
const NAV_CLEARANCE = 84; // never drop home spot under the floating nav
const PERCH_MIN_TOP = 115; // above-label perch needs room above the section label
const PERCH_LEAVE_TOP = 100;
const PERCH_STICKY_TOP = 16; // sticky labels (e.g. My Process) sit near top-6: perch beside them instead of above
const HOME_KEY = "byte-home";
const TUCK_KEY = "byte-tucked";

/* ───────────────────────── face vocabulary ───────────────────────── */

type Eyes = "open" | "wide" | "up" | "half" | "happy" | "closed" | "heart" | "spiral" | "uneven";
type Brows = "none" | "raised" | "soft" | "worried" | "tilted";
type Mouth = "smile" | "grin" | "laugh" | "o" | "small-o" | "wavy" | "flat" | "cat" | "yawn" | "talk";
type Arms = "rest" | "up" | "wave" | "clap" | "shrug" | "hug" | "flop" | "present" | "cheer";
type Body = "breathe" | "bounce" | "wobble" | "slump" | "tilt" | "lean" | "still" | "nod" | "swing";
type Face = { eyes: Eyes; brows: Brows; mouth: Mouth; arms: Arms; body: Body; blush: number };

const FACES: Record<MascotMood, Face> = {
  idle: { eyes: "open", brows: "none", mouth: "smile", arms: "rest", body: "breathe", blush: 0.3 },
  love: { eyes: "heart", brows: "none", mouth: "grin", arms: "hug", body: "bounce", blush: 0.9 },
  curious: { eyes: "wide", brows: "raised", mouth: "small-o", arms: "rest", body: "tilt", blush: 0.3 },
  happy: { eyes: "happy", brows: "none", mouth: "grin", arms: "up", body: "bounce", blush: 0.7 },
  wow: { eyes: "wide", brows: "raised", mouth: "o", arms: "up", body: "still", blush: 0.3 },
  think: { eyes: "up", brows: "tilted", mouth: "flat", arms: "rest", body: "lean", blush: 0.2 },
  listen: { eyes: "open", brows: "soft", mouth: "smile", arms: "rest", body: "nod", blush: 0.4 },
  celebrate: { eyes: "happy", brows: "none", mouth: "laugh", arms: "cheer", body: "bounce", blush: 0.8 },
  confused: { eyes: "uneven", brows: "tilted", mouth: "wavy", arms: "shrug", body: "tilt", blush: 0.2 },
  worried: { eyes: "wide", brows: "worried", mouth: "wavy", arms: "up", body: "still", blush: 0.3 },
  dizzy: { eyes: "spiral", brows: "none", mouth: "wavy", arms: "flop", body: "wobble", blush: 0.4 },
  shy: { eyes: "happy", brows: "soft", mouth: "cat", arms: "hug", body: "lean", blush: 1 },
  held: { eyes: "wide", brows: "raised", mouth: "o", arms: "up", body: "swing", blush: 0.5 },
  drowsy: { eyes: "half", brows: "none", mouth: "yawn", arms: "rest", body: "slump", blush: 0.2 },
  sleep: { eyes: "closed", brows: "none", mouth: "small-o", arms: "rest", body: "slump", blush: 0.25 },
};

const EYE_L = 47;
const EYE_R = 73;
const EYE_Y = 66;
const HEART = "M0,5 C-7,0 -6.5,-6 -3,-6 C-1.3,-6 -0.3,-5 0,-3.8 C0.3,-5 1.3,-6 3,-6 C6.5,-6 7,0 0,5Z";
const STAR = "M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z";
const pop = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.14 },
};
const fillBox = { transformBox: "fill-box" as const, transformOrigin: "center" };

/** One eye with a big and a small catch-light: the light is what makes it look alive. */
const GlossyEye = ({ x, y, rx, ry, blink }: { x: number; y: number; rx: number; ry: number; blink: boolean }) => (
  <motion.g style={fillBox} animate={{ scaleY: blink ? 0.08 : 1 }} transition={{ duration: 0.07 }}>
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={INK} />
    <circle cx={x + rx * 0.35} cy={y - ry * 0.4} r={rx * 0.38} fill="#fff" />
    <circle cx={x - rx * 0.3} cy={y + ry * 0.35} r={rx * 0.17} fill="#fff" opacity={0.75} />
  </motion.g>
);

const EyesPart = ({ eyes, blink }: { eyes: Eyes; blink: boolean }) => {
  const both = (f: (x: number) => JSX.Element) => [EYE_L, EYE_R].map((x) => <g key={x}>{f(x)}</g>);
  const arc = (d: string) =>
    both((x) => (
      <path d={d} transform={`translate(${x} ${EYE_Y})`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
    ));
  let inner: JSX.Element | JSX.Element[];
  switch (eyes) {
    case "wide":
      inner = both((x) => <GlossyEye x={x} y={EYE_Y} rx={6.6} ry={8.4} blink={blink} />);
      break;
    case "up":
      inner = both((x) => <GlossyEye x={x + 1.6} y={EYE_Y - 2.6} rx={5.2} ry={6.8} blink={blink} />);
      break;
    case "uneven":
      inner = [
        <GlossyEye key="l" x={EYE_L} y={EYE_Y + 1} rx={3.8} ry={4.6} blink={blink} />,
        <GlossyEye key="r" x={EYE_R} y={EYE_Y - 1} rx={6.4} ry={8.2} blink={blink} />,
      ];
      break;
    case "half":
      inner = both((x) => (
        <g>
          <path d={`M${x - 5.6} ${EYE_Y} A5.6 5.6 0 0 0 ${x + 5.6} ${EYE_Y} Z`} fill={INK} />
          <path d={`M${x - 6.4} ${EYE_Y - 0.4} L${x + 6.4} ${EYE_Y - 0.4}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        </g>
      ));
      break;
    case "happy":
      inner = arc("M-5.6 2.6 Q0 -5.6 5.6 2.6");
      break;
    case "closed":
      inner = arc("M-5.2 0 Q0 3.8 5.2 0");
      break;
    case "heart":
      inner = both((x) => (
        <g transform={`translate(${x} ${EYE_Y})`}>
          <motion.g style={fillBox} animate={{ scale: [1.4, 1.65, 1.4] }} transition={{ duration: 0.7, repeat: Infinity }}>
            <path d={HEART} fill={ROSE} />
            <circle cx={-2.6} cy={-3} r={1.2} fill="#fff" opacity={0.85} />
          </motion.g>
        </g>
      ));
      break;
    case "spiral":
      inner = both((x) => (
        <g transform={`translate(${x} ${EYE_Y})`}>
          <motion.path
            d="M0 0 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0 a4 4 0 1 1 -8 0 a5 5 0 1 1 10 0"
            fill="none"
            stroke={INK}
            strokeWidth={1.7}
            strokeLinecap="round"
            style={fillBox}
            animate={{ rotate: 360 }}
            transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
          />
        </g>
      ));
      break;
    default:
      inner = both((x) => <GlossyEye x={x} y={EYE_Y} rx={5.4} ry={7.2} blink={blink} />);
  }
  return (
    <motion.g key={eyes} {...pop} style={fillBox}>
      {inner}
    </motion.g>
  );
};

const BROWS: Record<Exclude<Brows, "none">, [string, string]> = {
  raised: ["M41 52 Q47 48 53 52", "M67 52 Q73 48 79 52"],
  soft: ["M42 55 Q47 53 52 55", "M68 55 Q73 53 78 55"],
  worried: ["M42 55 L52 51", "M68 51 L78 55"],
  tilted: ["M42 55 L52 55", "M67 52 Q73 47.5 79 51"],
};

const BrowsPart = ({ brows }: { brows: Brows }) =>
  brows === "none" ? null : (
    <motion.g key={brows} {...pop} style={fillBox} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round">
      <path d={BROWS[brows][0]} />
      <path d={BROWS[brows][1]} />
    </motion.g>
  );

const MouthPart = ({ mouth }: { mouth: Mouth }) => {
  const line = { fill: "none", stroke: INK, strokeWidth: 2.5, strokeLinecap: "round" as const };
  let m: JSX.Element;
  switch (mouth) {
    case "grin":
      m = (
        <g>
          <path d="M53.5 82 Q60 92 66.5 82 Z" fill={INK} />
          <ellipse cx={60} cy={87.2} rx={2.6} ry={1.4} fill={ROSE} />
        </g>
      );
      break;
    case "laugh":
      m = (
        <g>
          <path d="M51.5 81 Q60 97 68.5 81 Z" fill={INK} />
          <ellipse cx={60} cy={89.5} rx={3.4} ry={1.9} fill={ROSE} />
        </g>
      );
      break;
    case "o":
      m = <ellipse cx={60} cy={85} rx={2.9} ry={3.5} fill={INK} />;
      break;
    case "talk":
      m = (
        <motion.ellipse
          cx={60}
          cy={84.6}
          rx={3.1}
          ry={2.8}
          fill={INK}
          style={{ transformOrigin: "60px 84.6px" }}
          animate={{ scaleY: [0.35, 1.15, 0.45, 1, 0.35] }}
          transition={{ duration: 0.36, repeat: Infinity, ease: "easeInOut" }}
        />
      );
      break;
    case "small-o":
      m = <ellipse cx={60} cy={85} rx={1.9} ry={2.3} fill={INK} />;
      break;
    case "yawn":
      m = (
        <motion.ellipse
          cx={60}
          cy={85}
          rx={3.4}
          ry={4.4}
          fill={INK}
          style={fillBox}
          animate={{ scaleY: [0.4, 1.15, 0.4] }}
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.2 }}
        />
      );
      break;
    case "wavy":
      m = <path d="M53 85 q1.75 -2 3.5 0 t3.5 0 t3.5 0 t3.5 0" {...line} strokeWidth={2.1} />;
      break;
    case "flat":
      m = <path d="M56 85 L64 85" {...line} />;
      break;
    case "cat":
      m = <path d="M54 83.5 q3 3.4 6 0 q3 3.4 6 0" {...line} strokeWidth={2.2} />;
      break;
    default:
      m = <path d="M54.5 83 Q60 88.5 65.5 83" {...line} />;
  }
  return (
    <motion.g key={mouth} {...pop} style={fillBox}>
      {m}
    </motion.g>
  );
};

/** Arm angles in degrees (left, right). 0 = hanging straight down from the shoulder. */
const ARMS: Record<Arms, { l: number | number[]; r: number | number[]; dur?: number }> = {
  rest: { l: 24, r: -24 },
  up: { l: 150, r: -150 },
  wave: { l: 24, r: [-125, -168, -125], dur: 0.5 },
  clap: { l: [-50, -28, -50], r: [50, 28, 50], dur: 0.32 },
  shrug: { l: 105, r: -105 },
  hug: { l: -38, r: 38 },
  flop: { l: [30, 62, 30], r: [-30, -62, -30], dur: 0.9 },
  present: { l: 24, r: -98 },
  cheer: { l: [148, 172, 148], r: [-148, -172, -148], dur: 0.45 },
};

const Arm = ({ side, angle, dur }: { side: "l" | "r"; angle: number | number[]; dur?: number }) => {
  const px = side === "l" ? 26 : 94;
  return (
    <motion.g
      style={{ transformBox: "fill-box", originX: 0.5, originY: 0 }} // pivot at the shoulder
      animate={{ rotate: angle }}
      transition={
        Array.isArray(angle)
          ? { duration: dur ?? 0.6, repeat: Infinity, ease: "easeInOut" }
          : { type: "spring", stiffness: 260, damping: 15 }
      }
    >
      <ellipse cx={px} cy={83} rx={5} ry={10} fill="url(#byte-arm)" stroke="rgba(255,255,255,0.35)" strokeWidth={0.8} />
    </motion.g>
  );
};

const BODY: Record<Body, object> = {
  breathe: { y: 0, rotate: 0, scaleX: [1, 0.99, 1], scaleY: [1, 1.035, 1], transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } },
  bounce: { y: [0, -4, 0], rotate: 0, scaleX: 1, scaleY: [1, 1.03, 1], transition: { duration: 0.55, repeat: Infinity } },
  wobble: { y: 0, rotate: [-10, 10, -10], scaleX: 1, scaleY: 1, transition: { duration: 0.5, repeat: Infinity } },
  slump: { y: 3, rotate: -5, scaleX: 1, scaleY: [0.97, 1, 0.97], transition: { duration: 3, repeat: Infinity } },
  tilt: { y: -1, rotate: 8, scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 260, damping: 14 } },
  lean: { y: 0, rotate: -7, scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 220, damping: 14 } },
  still: { y: 0, rotate: 0, scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 300, damping: 18 } },
  nod: { y: [0, 2.5, 0], rotate: 0, scaleX: 1, scaleY: 1, transition: { duration: 0.9, repeat: Infinity } },
  swing: { y: 0, rotate: [-7, 7, -7], scaleX: 1, scaleY: 1.04, transition: { duration: 0.8, repeat: Infinity } },
};

/** Moods that carry a little something above the head. */
const Aura = ({ mood }: { mood: MascotMood }) => {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 0 },
    animate: { opacity: [0, 1, 0], y: -16 },
    transition: { duration: 1.6, delay, repeat: Infinity, repeatDelay: 0.3, ease: "easeOut" as const },
  });
  switch (mood) {
    case "love":
      return (
        <g>
          <g transform="translate(96 34) scale(0.7)"><motion.path d={HEART} fill={ROSE} {...rise(0)} /></g>
          <g transform="translate(106 46) scale(0.5)"><motion.path d={HEART} fill={ROSE} {...rise(0.8)} /></g>
        </g>
      );
    case "sleep":
      return (
        <g fill="#e8ebf0" fontFamily="Space Grotesk, monospace" fontWeight={600}>
          <g transform="translate(92 36)"><motion.text fontSize={13} {...rise(0)}>z</motion.text></g>
          <g transform="translate(102 25)"><motion.text fontSize={9} {...rise(0.9)}>z</motion.text></g>
        </g>
      );
    case "confused":
      return (
        <g transform="translate(94 34)">
          <motion.text
            fontSize={20}
            fontWeight={700}
            fill="#fbbf24"
            fontFamily="Syne, sans-serif"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, rotate: [0, 12, -8, 0] }}
            transition={{ duration: 0.6 }}
          >
            ?
          </motion.text>
        </g>
      );
    case "think":
      return (
        <g fill="#e8ebf0">
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              cx={90 + i * 7}
              cy={30 - i * 4}
              r={2 + i * 0.6}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.2, delay: i * 0.2, repeat: Infinity }}
            />
          ))}
        </g>
      );
    case "dizzy":
      return (
        <g transform="translate(60 34)">
          <g transform="scale(1 0.38)">
            <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}>
              {[0, 120, 240].map((a) => (
                <path key={a} d={STAR} fill="#fbbf24" transform={`rotate(${a}) translate(30 0) scale(0.9 2.4)`} />
              ))}
            </motion.g>
          </g>
        </g>
      );
    case "wow":
      return (
        <g>
          {[
            [20, 40, -0.2],
            [100, 40, 0.15],
          ].map(([x, y, d], i) => (
            <motion.path
              key={i}
              d={`M${x} ${y} l${d * 30} -8`}
              stroke="#fbbf24"
              strokeWidth={2.4}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: [0, 1, 0] }}
              transition={{ duration: 0.6 }}
            />
          ))}
        </g>
      );
    default:
      return null;
  }
};

/* ───────────────────────── particles ───────────────────────── */

type Particle = { id: number; kind: "heart" | "star" | "confetti"; dx: number; dy: number; r: number; c: string };
const CONFETTI = ["#22d3ee", ROSE, "#10b981", "#818cf8", "#fbbf24"];
let particleId = 0;

const ParticleView = ({ p, done }: { p: Particle; done: () => void }) => (
  <motion.g
    initial={{ x: 60, y: 46, opacity: 0, scale: 0.4, rotate: 0 }}
    animate={{ x: 60 + p.dx, y: 46 + p.dy, opacity: [0, 1, 0], scale: [0.4, 1, 0.8], rotate: p.r }}
    transition={{ duration: p.kind === "confetti" ? 1.3 : 1.05, ease: "easeOut" }}
    onAnimationComplete={done}
  >
    {p.kind === "heart" && <path d={HEART} fill={p.c} transform="scale(0.9)" />}
    {p.kind === "star" && <path d={STAR} fill={p.c} />}
    {p.kind === "confetti" && <rect x={-2} y={-3.5} width={4} height={7} rx={1} fill={p.c} />}
  </motion.g>
);

/* ───────────────────────── the thought cloud ───────────────────────── */

/**
 * A thought cloud that types its line out, so the mascot feels like it is talking.
 * The full sentence is laid out invisibly first, so the cloud never grows while typing.
 */
const ThoughtCloud = ({
  text,
  side,
  alignRight = false,
  onTyped,
}: {
  text: string;
  side: "right" | "up";
  alignRight?: boolean;
  onTyped: () => void;
}) => {
  const chars = useMemo(() => Array.from(text), [text]);
  const [n, setN] = useState(0);
  const typed = useRef(onTyped);
  typed.current = onTyped;
  useEffect(() => {
    setN(0);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= chars.length) {
        clearInterval(id);
        typed.current();
      }
    }, TYPE_MS);
    return () => clearInterval(id);
  }, [chars]);
  const typing = n < chars.length;
  const place =
    side === "right"
      ? "left-[calc(100%+14px)] top-[-4px] origin-left"
      : alignRight
        ? "bottom-[calc(100%+18px)] right-[28%] origin-bottom-right"
        : "bottom-[calc(100%+18px)] left-[28%] origin-bottom-left";

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.8, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85, y: 4, transition: { duration: 0.16 } }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={`pointer-events-none absolute ${place} w-max max-w-[min(250px,calc(100vw-96px))] md:max-w-[280px]`}
    >
      <div className="relative rounded-[20px] px-4 py-2.5 shadow-[0_14px_34px_-12px_rgba(34,211,238,0.6)]" style={{ background: CLOUD }}>
        {/* the bumps that make it a cloud rather than a box */}
        <span className="absolute -top-2 left-3 h-5 w-5 rounded-full" style={{ background: CLOUD }} />
        <span className="absolute -top-3.5 left-7 h-8 w-8 rounded-full" style={{ background: CLOUD }} />
        <span className="absolute -top-2 left-14 h-5 w-5 rounded-full" style={{ background: CLOUD }} />
        <p className="relative grid font-sans text-[13px] font-medium leading-snug text-[#062a33]">
          <span className="invisible col-start-1 row-start-1">{text}</span>
          <span className="col-start-1 row-start-1">
            {chars.slice(0, n).join("")}
            {typing && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[#062a33]" />}
          </span>
        </p>
      </div>
      {/* thought dots trailing back to the mascot */}
      {side === "right" ? (
        <>
          <span className="absolute -left-2.5 bottom-3 h-2.5 w-2.5 rounded-full" style={{ background: CLOUD }} />
          <span className="absolute -left-[18px] bottom-1 h-1.5 w-1.5 rounded-full" style={{ background: CLOUD }} />
        </>
      ) : alignRight ? (
        <>
          <span className="absolute -bottom-2.5 right-3 h-2.5 w-2.5 rounded-full" style={{ background: CLOUD }} />
          <span className="absolute -bottom-[18px] right-1 h-1.5 w-1.5 rounded-full" style={{ background: CLOUD }} />
        </>
      ) : (
        <>
          <span className="absolute -bottom-2.5 left-3 h-2.5 w-2.5 rounded-full" style={{ background: CLOUD }} />
          <span className="absolute -bottom-[18px] left-1 h-1.5 w-1.5 rounded-full" style={{ background: CLOUD }} />
        </>
      )}
    </motion.div>
  );
};

/* ───────────────────────── the mascot ───────────────────────── */

const isDesktop = () => window.innerWidth >= 768;
const sizeNow = () => (isDesktop() ? 72 : 52);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isModalOpen = () => !!document.querySelector('[role="dialog"][aria-modal="true"]');
const readJSON = <T,>(k: string): T | null => {
  try {
    return JSON.parse(sessionStorage.getItem(k) ?? "null") as T | null;
  } catch {
    return null;
  }
};

type Say = { id: number; text: string; from: "section" | "mood" | "greet" | "chat" };

export const Mascot = () => {
  const reduce = !!useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);

  // what it is feeling
  const [near, setNear] = useState<MascotMood | null>(null);
  const [event, setEvent] = useState<MascotMood | null>(null);
  const eventLine = useRef<string | undefined>(undefined);
  const eventT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [hover, setHover] = useState(false);
  const [shy, setShy] = useState(false);
  const [held, setHeld] = useState(false);
  const [listening, setListening] = useState(false);
  const [idleLevel, setIdleLevel] = useState<0 | 1 | 2>(2); // 0 awake, 1 drowsy, 2 asleep — arrives asleep
  const idleLevelRef = useRef<0 | 1 | 2>(2);
  idleLevelRef.current = idleLevel;
  const [armsOverride, setArmsOverride] = useState<Arms | null>(null);
  const [blink, setBlink] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [alignRight, setAlignRight] = useState(false);

  // where it is
  const [shown] = useState(true); // visible right after splash; sits beside the portrait on the hero
  const [tucked, setTucked] = useState(() => readJSON<boolean>(TUCK_KEY) === true);
  const tuckedRef = useRef(tucked);
  tuckedRef.current = tucked;
  const [perch, setPerch] = useState<HTMLElement | null>(null);
  const perchRef = useRef<HTMLElement | null>(null);
  perchRef.current = perch;
  const homeRef = useRef<{ x: number; y: number } | null>(readJSON(HOME_KEY));
  const [showClose, setShowClose] = useState(false);

  // what it is saying
  const [say, setSay] = useState<Say | null>(null);
  const sayRef = useRef<Say | null>(null);
  const sayT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [talking, setTalking] = useState(false);
  const settleRef = useRef<() => void>(() => {});
  const once = useRef(new Set<string>());
  const woke = useRef(false);

  // motion values: eyes, position, gestures
  const lookX = useSpring(0, { stiffness: 240, damping: 20 });
  const lookY = useSpring(0, { stiffness: 240, damping: 20 });
  const lookHold = useRef(0); // until when something other than the cursor decides where it looks
  const posX = useSpring(0, { stiffness: 180, damping: 22, mass: 0.65 });
  const posY = useSpring(0, { stiffness: 180, damping: 22, mass: 0.65 });
  const tilt = useTransform(useVelocity(posX), [-1400, 0, 1400], [-14, 0, 14]);
  const jy = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const spin = useMotionValue(0);
  const shadowScale = useTransform(jy, [-70, 0], [0.45, 1]);
  const shadowOpacity = useTransform(jy, [-70, 0], [0.2, 0.55]);
  // look somewhere on purpose for a while; the cursor takes over again after `ms`
  const gazeAt = (x: number, y: number, ms: number) => {
    lookHold.current = performance.now() + ms;
    lookX.set(x);
    lookY.set(y);
  };

  // head turn: the gaze, read as how far the head turns (-1…1). Things on the front of the
  // sphere slide toward the look and foreshorten as they near the rim, the far cheek squashes,
  // the antenna leans — a 3/4 left or right, a look up or down, without leaving 2D.
  // asleep or seeing stars, the head stays put: no following the cursor with closed eyes
  const turnGain = useSpring(1, { stiffness: 200, damping: 22 });
  const turnX = useTransform([lookX, turnGain], ([v, g]: number[]) => clamp(v / 3.6, -1, 1) * g);
  const turnY = useTransform([lookY, turnGain], ([v, g]: number[]) => clamp(v / 2.8, -1, 1) * g);
  const faceX = useTransform(turnX, (t) => t * 9);
  const faceY = useTransform(turnY, (t) => t * 6.5);
  const faceSX = useTransform(turnX, (t) => 1 - Math.abs(t) * 0.16);
  const faceSY = useTransform(turnY, (t) => 1 - Math.abs(t) * 0.12);
  const cheekX = useTransform(turnX, (t) => t * 7.5);
  const cheekY = useTransform(turnY, (t) => t * 4.5);
  const cheekLS = useTransform(turnX, (t) => 1 - Math.max(0, -t) * 0.55);
  const cheekRS = useTransform(turnX, (t) => 1 - Math.max(0, t) * 0.55);
  const antX = useTransform(turnX, (t) => t * 3.8);
  const antY = useTransform(turnY, (t) => -t * 2.4); // the crown tips back as it looks up
  const antR = useTransform(turnX, (t) => t * 13);
  const shineX = useTransform(turnX, (t) => t * -3); // the light stays; the sphere turns under it

  const mood: MascotMood = reduce
    ? "idle"
    : held
      ? "held"
      : tucked
        ? "idle"
        : (event ??
          near ??
          (hover ? (shy ? "shy" : "happy") : listening ? "listen" : idleLevel === 2 ? "sleep" : idleLevel === 1 ? "drowsy" : "idle"));
  const face = FACES[mood];
  const arms: Arms = armsOverride ?? (perch && talking ? "present" : face.arms);
  const headFree = face.eyes !== "closed" && face.eyes !== "spiral";
  useEffect(() => turnGain.set(headFree ? 1 : 0), [headFree, turnGain]);
  const mouth: Mouth = talking && mood !== "sleep" && face.mouth !== "laugh" ? "talk" : face.mouth;

  /* ── helpers ── */

  const react = (m: MascotMood | null, ms: number, line?: string) => {
    clearTimeout(eventT.current);
    eventLine.current = line;
    setEvent(m);
    if (m) eventT.current = setTimeout(() => setEvent(null), ms);
  };

  const wakeUp = () => {
    woke.current = true;
    setIdleLevel(0);
  };

  const speak = (text: string, from: Say["from"], hold = 2600) => {
    if (reduce || tuckedRef.current) return;
    clearTimeout(sayT.current);
    const s = { id: Date.now() + Math.random(), text, from };
    sayRef.current = s;
    setSay(s);
    setTalking(true);
    sayT.current = setTimeout(() => {
      sayRef.current = null;
      setSay(null);
      setTalking(false);
      settleRef.current();
    }, 420 + Array.from(text).length * TYPE_MS + hold);
  };

  const hush = () => {
    clearTimeout(sayT.current);
    sayRef.current = null;
    setSay(null);
    setTalking(false);
  };

  const wave = (ms = 2200) => {
    setArmsOverride("wave");
    setTimeout(() => setArmsOverride((a) => (a === "wave" ? null : a)), ms);
  };

  const spawn = (kind: Particle["kind"], n: number) => {
    if (reduce) return;
    const fresh = Array.from({ length: n }, () => ({
      id: ++particleId,
      kind,
      dx: (Math.random() - 0.5) * (kind === "confetti" ? 110 : 60),
      dy: -30 - Math.random() * (kind === "confetti" ? 40 : 26),
      r: (Math.random() - 0.5) * (kind === "confetti" ? 540 : 60),
      c: kind === "heart" ? ROSE : kind === "star" ? "#fbbf24" : CONFETTI[particleId % CONFETTI.length],
    }));
    setParticles((p) => [...p, ...fresh].slice(-24));
  };

  /** Squash, leap, stretch, land. With `flip`, a full somersault at the top. */
  const hop = async (h = 14, flip = false) => {
    if (reduce) return;
    await Promise.all([animate(sy, 0.8, { duration: 0.09 }), animate(sx, 1.15, { duration: 0.09 })]);
    animate(sy, [0.8, 1.14, 1], { duration: flip ? 0.7 : 0.5 });
    animate(sx, [1.15, 0.9, 1], { duration: flip ? 0.7 : 0.5 });
    if (flip) animate(spin, [0, 360], { duration: 0.62, ease: "easeInOut" }).then(() => spin.set(0));
    await animate(jy, [0, -h, 0], { duration: flip ? 0.66 : 0.42, ease: ["easeOut", "easeIn"] });
    animate(sy, [1, 0.86, 1], { duration: 0.22 });
    animate(sx, [1, 1.1, 1], { duration: 0.22 });
  };

  const homeSpot = () => {
    const s = sizeNow();
    const def = { x: isDesktop() ? 20 : 8, y: window.innerHeight - s - (isDesktop() ? 20 : 12) };
    const h = homeRef.current ?? def;
    return {
      x: clamp(h.x, 4, window.innerWidth - s - 4),
      y: clamp(h.y, NAV_CLEARANCE, window.innerHeight - s - 4),
    };
  };

  /** Put the mascot where it belongs right now: above/beside its perch, beside the hero portrait, at home, or peeking when tucked. */
  const place = (jump = false) => {
    const s = sizeNow();
    const home = homeSpot();
    const modal = isModalOpen();
    let { x, y } = home;
    let rightAligned = home.x + s / 2 > window.innerWidth * 0.55;
    if (tuckedRef.current) {
      x = isDesktop() ? 20 : 8;
      y = window.innerHeight - s * 0.42;
      rightAligned = false;
    } else if (perchRef.current && !modal) {
      const r = perchRef.current.getBoundingClientRect();
      if (r.top < PERCH_MIN_TOP && isDesktop()) {
        const textRight = perchRef.current.lastElementChild?.getBoundingClientRect().right ?? r.left + 220;
        x = Math.min(textRight + 16, window.innerWidth - s - 280);
        y = Math.max(12, r.top - s * 0.42);
      } else {
        x = r.left - 6;
        y = r.top - s - 8;
      }
      rightAligned = false;
    } else if (!modal && window.scrollY <= window.innerHeight * 0.45) {
      const portrait = document.querySelector<HTMLElement>("[data-mascot-portrait]");
      if (portrait) {
        const pr = portrait.getBoundingClientRect();
        x = isDesktop() ? Math.max(20, pr.left - s - 22) : 10;
        y = clamp(pr.top + pr.height * 0.45, NAV_CLEARANCE + 12, window.innerHeight - s - 76);
        rightAligned = false;
      }
    }
    setAlignRight(rightAligned);
    if (jump) {
      posX.jump(x);
      posY.jump(y);
    } else {
      if (Math.abs(posX.get() - x) > 0.25) posX.set(x);
      if (Math.abs(posY.get() - y) > 0.25) posY.set(y);
    }
  };

  /* ── where it is ── */

  useEffect(() => {
    place(true);
    const onResize = () => place(true);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // while perched, follow the label if its entrance/scroll shifts it, without spamming unchanged sets
  useEffect(() => {
    place();
    if (!perch) {
      setSay((s) => (s?.from === "section" ? null : s));
      return;
    }
    let raf = 0;
    let lastL = -9999;
    let lastT = -9999;
    let idleFrames = 0;
    const follow = () => {
      const el = perchRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (Math.abs(r.left - lastL) > 0.25 || Math.abs(r.top - lastT) > 0.25) {
        lastL = r.left;
        lastT = r.top;
        idleFrames = 0;
        place();
      } else {
        idleFrames += 1;
      }
      if (idleFrames < 30) {
        raf = requestAnimationFrame(follow);
      } else {
        raf = 0;
      }
    };
    const bump = () => {
      idleFrames = 0;
      if (!raf) raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    window.addEventListener("scroll", bump, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", bump);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perch, tucked]);

  useEffect(() => {
    let wasInHero = window.scrollY <= window.innerHeight * 0.45;
    const onScroll = () => {
      const inHero = window.scrollY <= window.innerHeight * 0.45;
      if (inHero !== wasInHero || inHero) {
        wasInHero = inHero;
        if (!perchRef.current && !drag.current?.moved) place();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // wakes up right after mounting: near the hero portrait at top, or greeting by time of day if loaded scrolled down
  useEffect(() => {
    if (reduce || !shown || woke.current) return;
    const t = setTimeout(() => {
      wakeUp();
      if (tuckedRef.current || perchRef.current || isModalOpen()) return;
      hop(10);
      wave();
      if (window.scrollY <= window.innerHeight * 0.45) {
        react("shy", 4200);
        speak("This is me! 🫣😍", "mood", 3200);
      } else {
        speak(TALK.hello(), "greet", 1400);
      }
    }, 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, shown]);

  /* ── small life: blinking, mouth while talking, looking around ── */

  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        t = setTimeout(() => {
          setBlink(false);
          // now and then a double blink, like people do
          if (Math.random() < 0.25) {
            t = setTimeout(() => {
              setBlink(true);
              t = setTimeout(() => {
                setBlink(false);
                loop();
              }, 110);
            }, 140);
          } else loop();
        }, 120);
      }, 2400 + Math.random() * 3400);
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  // hovering it for a while makes it shy
  useEffect(() => {
    if (!hover) return setShy(false);
    const t = setTimeout(() => setShy(true), 2600);
    return () => clearTimeout(t);
  }, [hover]);

  /* ── reactions sent from other components (contact form etc.) ── */

  useEffect(() => {
    if (reduce) return;
    const onReact = (e: Event) => {
      const { mood: m, ms, line } = (e as CustomEvent<MascotReaction>).detail;
      wakeUp();
      setPerch(null);
      if (m === "idle") {
        react(null, 0);
        hush();
        requestAnimationFrame(() => place());
        setTimeout(() => place(), 340);
        return;
      }
      react(m, ms, line);
      const customOrMoodLine = line ?? MOOD_LINES[m];
      if (customOrMoodLine) speak(customOrMoodLine, "mood", Math.max(1800, ms - 600));
      requestAnimationFrame(() => place());
      if (m === "celebrate") {
        hop(22);
        spawn("confetti", 14);
        setArmsOverride("clap");
        setTimeout(() => setArmsOverride((a) => (a === "clap" ? null : a)), 1400);
      }
      if (m === "confused") hop(5);
    };
    window.addEventListener(MASCOT_EVENT, onReact);
    return () => window.removeEventListener(MASCOT_EVENT, onReact);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  // moods with something to say think it out loud (Hire Me, resume, form results)
  useEffect(() => {
    if (reduce || !shown) return;
    if (event !== mood) {
      const line = MOOD_LINES[mood];
      if (line) speak(line, "mood", 2200);
    }
    if (mood === "love") spawn("heart", 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood, reduce, shown]);

  /* ── section labels: glide over, say one line, head home ── */

  useEffect(() => {
    if (reduce) return;
    const greeted = new Set<string>();
    let settleT: ReturnType<typeof setTimeout>;
    let leaveT: ReturnType<typeof setTimeout>;
    let raf = 0;

    const goHome = () => {
      clearTimeout(leaveT);
      setPerch(null);
    };

    const check = () => {
      raf = 0;
      const el = perchRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const minTop = isDesktop() ? PERCH_STICKY_TOP : PERCH_LEAVE_TOP;
      if (r.top < minTop || r.top > window.innerHeight * 0.94) goHome();
    };

    const settle = () => {
      if (perchRef.current || tuckedRef.current || isModalOpen() || window.scrollY < window.innerHeight * 0.45) return;
      if (sayRef.current?.from === "greet") {
        // retry shortly so a section visible right after greeting doesn't get skipped
        clearTimeout(settleT);
        settleT = setTimeout(settle, 400);
        return;
      }
      const vh = window.innerHeight;
      const minTop = isDesktop() ? PERCH_STICKY_TOP : PERCH_MIN_TOP;
      const hit = Array.from(document.querySelectorAll<HTMLElement>("[data-mascot-anchor]")).find((el) => {
        const key = el.dataset.mascotAnchor!;
        const r = el.getBoundingClientRect();
        return r.width > 0 && !greeted.has(key) && r.top >= minTop && r.top <= vh * 0.85 && SECTION_LINES[key];
      });
      if (!hit) return;
      const key = hit.dataset.mascotAnchor!;
      greeted.add(key);
      wakeUp();
      setPerch(hit);
      gazeAt(2, 2.6, 260); // lands looking down at the heading it is about to introduce…
      setTimeout(() => {
        if (perchRef.current !== hit) return;
        gazeAt(2.6, -0.4, 2600); // …then turns 3/4 toward the cloud and the reader
        speak(SECTION_LINES[key], "section", 3600);
      }, 260);
      clearTimeout(leaveT);
      leaveT = setTimeout(goHome, 260 + SECTION_LINES[key].length * TYPE_MS + 4000);
    };
    settleRef.current = settle;

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
      // only perch once scrolling pauses, so fast scrolling never sends it flying around
      clearTimeout(settleT);
      settleT = setTimeout(settle, 180);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(settleT);
      clearTimeout(leaveT);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  /* ── the visitor: cursor, scroll, idle, leaving, coming back, copying, the form ── */

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    let px = -1;
    let py = -1;
    let idleTs: ReturnType<typeof setTimeout>[] = [];
    let tapT: ReturnType<typeof setTimeout>;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let dizzyAt = 0;
    let awayAt = 0;
    let copyAt = 0;

    const lookAt = (x: number, y: number, ms: number) => {
      lookHold.current = performance.now() + ms;
      lookX.set(x);
      lookY.set(y);
    };

    let lastSchedule = 0;

    const activity = () => {
      if (woke.current && idleLevelRef.current !== 0) setIdleLevel(0);
      const now = performance.now();
      if (idleLevelRef.current === 0 && now - lastSchedule < 1000 && idleTs.length > 0) return;
      lastSchedule = now;
      idleTs.forEach(clearTimeout);
      idleTs = [
        // a curious glance around the room…
        setTimeout(() => {
          // 3/4 left, 3/4 right, a peek up at the page, then back to you
          lookAt(-3.4, 0.4, 800);
          idleTs.push(
            setTimeout(() => lookAt(3.4, 0.4, 800), 850),
            setTimeout(() => lookAt(0.8, -2.6, 700), 1700),
            setTimeout(() => lookAt(0, 0, 300), 2450),
          );
        }, LOOK_AROUND_MS),
        // …a yawn…
        setTimeout(() => woke.current && setIdleLevel(1), DROWSY_AFTER_MS),
        // …and off to sleep
        setTimeout(() => setIdleLevel(2), SLEEP_AFTER_MS),
      ];
    };

    let lastPortraitHover = 0;
    const check = () => {
      raf = 0;
      if (px < 0) return;
      const box = boxRef.current?.getBoundingClientRect();
      if (box && performance.now() > lookHold.current) {
        const dx = px - (box.left + box.width / 2);
        const dy = py - (box.top + box.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, d / 240);
        lookX.set((dx / d) * 3.6 * pull);
        lookY.set((dy / d) * 2.8 * pull);
      }
      const modal = isModalOpen();
      let best: { mood: MascotMood; d: number } | null = null;
      document.querySelectorAll<HTMLElement>("[data-mascot]").forEach((el) => {
        if (modal && !el.closest('[role="dialog"][aria-modal="true"]')) return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return; // hidden at this breakpoint
        const reach = el.dataset.mascotReach ? Number(el.dataset.mascotReach) : NEAR_PX;
        const ddx = Math.max(r.left - px, 0, px - r.right);
        const ddy = Math.max(r.top - py, 0, py - r.bottom);
        const d = Math.hypot(ddx, ddy);
        if (d <= reach && (!best || d < best.d)) best = { mood: el.dataset.mascot as MascotMood, d };
      });
      if (!best && !modal && window.scrollY <= window.innerHeight * 0.45) {
        const portrait = document.querySelector<HTMLElement>("[data-mascot-portrait]");
        if (portrait) {
          const pr = portrait.getBoundingClientRect();
          if (px >= pr.left - 24 && px <= pr.right + 24 && py >= pr.top && py <= pr.bottom) {
            const now = performance.now();
            if (now - lastPortraitHover > 5500) {
              lastPortraitHover = now;
              react("love", 3000);
              speak("This is me! 🫣😍", "mood", 2400);
            }
          }
        }
      }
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
      const now = performance.now();
      const dy = window.scrollY - lastY;
      const speed = Math.abs(dy) / Math.max(1, now - lastT);
      lastY = window.scrollY;
      lastT = now;
      // eyes glance the way the page moves
      if (Math.abs(dy) > 1 && now > lookHold.current) lookAt(lookX.get() * 0.4, dy > 0 ? 2.6 : -2.6, 380);
      // flung down the page: a little dizzy
      if (speed > 4.5 && now - dizzyAt > 3000 && !perchRef.current && woke.current && !tuckedRef.current) {
        dizzyAt = now;
        react("dizzy", 1100);
        if (!once.current.has("fast")) {
          once.current.add("fast");
          setTimeout(() => speak(TALK.fastScroll, "chat", 1800), 500);
        }
      }
      // read all the way to the bottom
      if (
        !once.current.has("end") &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24 &&
        !tuckedRef.current
      ) {
        once.current.add("end");
        setTimeout(() => {
          setPerch(null);
          wave();
          react("happy", 1600);
          speak(TALK.end, "chat", 2400);
        }, 700);
      }
    };
    const onLeaveDoc = () => {
      px = -1;
      setNear(null);
      lookX.set(0);
      lookY.set(0);
    };
    // the cursor heads for the tab bar: worried, once
    const onMouseOut = (e: MouseEvent) => {
      if (e.relatedTarget || e.clientY > 0 || once.current.has("leave")) return;
      if (performance.now() < 15_000 || !woke.current || tuckedRef.current) return;
      once.current.add("leave");
      react("worried", 2800);
      hop(6);
      speak(TALK.leaving, "chat", 2600);
    };
    // back from another tab after a while: a wave
    const onVisibility = () => {
      if (document.hidden) {
        awayAt = performance.now();
        return;
      }
      if (awayAt && performance.now() - awayAt > 15_000 && woke.current && !tuckedRef.current) {
        wakeUp();
        setTimeout(() => {
          hop(10);
          wave();
          react("happy", 1600);
          speak(TALK.back, "chat", 2000);
        }, 500);
      }
    };
    const onCopy = () => {
      const now = performance.now();
      if (now - copyAt < 10_000 || !woke.current || tuckedRef.current) return;
      copyAt = now;
      react("happy", 1200);
      spawn("star", 3);
      speak(TALK.copy, "chat", 1600);
    };
    // the contact form: it listens while the visitor writes, and watches the field they type in
    const inForm = (t: EventTarget | null) =>
      !!(t instanceof HTMLElement && t.closest("#contact form") && /INPUT|TEXTAREA/.test(t.tagName));
    const onFocusIn = (e: FocusEvent) => {
      if (!inForm(e.target)) return;
      wakeUp();
      setListening(true);
      if (!once.current.has("listen")) {
        once.current.add("listen");
        speak(TALK.listen, "chat", 1800);
      }
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!inForm(e.relatedTarget)) setListening(false);
    };
    const onInput = (e: Event) => {
      if (!inForm(e.target)) return;
      const r = (e.target as HTMLElement).getBoundingClientRect();
      const box = boxRef.current?.getBoundingClientRect();
      if (!box) return;
      const dx = r.left + Math.min(r.width, 240) - (box.left + box.width / 2);
      const dy = r.top + r.height / 2 - (box.top + box.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      lookAt((dx / d) * 3.6, (dy / d) * 2.8, 1500);
    };

    activity();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", activity);
    window.addEventListener("copy", onCopy);
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("input", onInput);
    document.documentElement.addEventListener("pointerleave", onLeaveDoc);
    return () => {
      cancelAnimationFrame(raf);
      idleTs.forEach(clearTimeout);
      clearTimeout(tapT);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("copy", onCopy);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("input", onInput);
      document.documentElement.removeEventListener("pointerleave", onLeaveDoc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, lookX, lookY]);

  useEffect(
    () => () => {
      clearTimeout(sayT.current);
      clearTimeout(eventT.current);
    },
    [],
  );

  /* ── playing with it: tap, double-tap, many taps, drag ── */

  const taps = useRef<number[]>([]);
  const tapLine = useRef(0);
  const lastTapTalk = useRef(0);
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const closeT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const untuck = () => {
    setTucked(false);
    sessionStorage.setItem(TUCK_KEY, "false");
    wakeUp();
    react("wow", 900);
    setTimeout(() => {
      hop(16);
      speak(TALK.unpeek, "chat", 1400);
    }, 250);
  };

  const tuck = () => {
    hush();
    setPerch(null);
    setTucked(true);
    sessionStorage.setItem(TUCK_KEY, "true");
  };

  const tap = (touch: boolean) => {
    if (reduce) return;
    if (tuckedRef.current) return untuck();
    wakeUp();
    if (touch) {
      setShowClose(true);
      clearTimeout(closeT.current);
      closeT.current = setTimeout(() => setShowClose(false), 3200);
    }
    const now = performance.now();
    taps.current = taps.current.filter((t) => now - t < 1600);
    const prev = taps.current[taps.current.length - 1];
    taps.current.push(now);

    if (taps.current.length >= 5) {
      taps.current = [];
      react("dizzy", 1900);
      spawn("star", 4);
      speak(TALK.dizzy, "chat", 1600);
      return;
    }
    if (prev && now - prev < 330) {
      // double tap: a somersault
      react("happy", 1300);
      hop(46, true);
      spawn("star", 5);
      speak(TALK.flip, "chat", 900);
      return;
    }
    react("happy", 1100);
    hop(14);
    spawn("heart", 2);
    if (now - lastTapTalk.current > 4000) {
      lastTapTalk.current = now;
      speak(TALK.taps[tapLine.current++ % TALK.taps.length], "chat", 1800);
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduce || tuckedRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone: dragging just won't capture */
    }
    drag.current = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: e.clientX - posX.get(),
      oy: e.clientY - posY.get(),
      moved: false,
    };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) {
      d.moved = true;
      setHeld(true);
      setPerch(null);
      hush();
    }
    if (d.moved) {
      const s = sizeNow();
      posX.jump(clamp(e.clientX - d.ox, 4, window.innerWidth - s - 4));
      posY.jump(clamp(e.clientY - d.oy, NAV_CLEARANCE, window.innerHeight - s - 4));
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) return tap(e.pointerType === "touch");
    // dropped: this is home now (for this visit)
    homeRef.current = { x: posX.get(), y: posY.get() };
    sessionStorage.setItem(HOME_KEY, JSON.stringify(homeRef.current));
    setAlignRight(homeRef.current.x + sizeNow() / 2 > window.innerWidth * 0.55);
    setHeld(false);
    react("wow", 700);
    hop(8);
    if (!once.current.has("drop")) {
      once.current.add("drop");
      setTimeout(() => speak(TALK.dropped, "chat", 1600), 300);
    }
  };

  /* ── drawing ── */

  return (
    <motion.div style={{ x: posX, y: posY }} className="pointer-events-none fixed left-0 top-0 z-[220] h-[52px] w-[52px] md:h-[72px] md:w-[72px]">
      <motion.div
        ref={boxRef}
        initial={false}
        animate={shown ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 28, scale: 0.7 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="group relative h-full w-full"
        style={{ pointerEvents: shown ? "auto" : "none", rotate: tilt }}
        onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
        onPointerLeave={() => setHover(false)}
      >
        <button
          type="button"
          aria-label={tucked ? "Bring back the page guide" : "Page guide. Tap to say hi, drag to move"}
          className={`block h-full w-full touch-none select-none rounded-full outline-offset-2 ${held ? "cursor-grabbing" : "cursor-grab"}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
            setHeld(false);
          }}
          onClick={(e) => e.detail === 0 && tap(false)} // keyboard activation
        >
          <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id="byte-body" cx="36%" cy="28%" r="80%">
                <stop offset="0%" stopColor="#e0fbff" />
                <stop offset="34%" stopColor="#3fdcf3" />
                <stop offset="78%" stopColor="#0fa5c4" />
                <stop offset="100%" stopColor="#0b6d86" />
              </radialGradient>
              <radialGradient id="byte-arm" cx="40%" cy="30%" r="80%">
                <stop offset="0%" stopColor="#a5f3fc" />
                <stop offset="100%" stopColor="#0e98b6" />
              </radialGradient>
              <radialGradient id="byte-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* ground shadow shrinks as it leaves the ground */}
            <motion.ellipse
              cx={60}
              cy={112}
              rx={26}
              ry={4}
              fill="#000"
              style={{ scaleX: shadowScale, opacity: shadowOpacity, transformBox: "fill-box", transformOrigin: "center" }}
            />

            <motion.g style={{ y: jy }}>
              <motion.g style={{ scaleX: sx, scaleY: sy, transformBox: "fill-box", originX: 0.5, originY: 1 }}>
                <motion.g style={{ rotate: spin, transformBox: "fill-box", originX: 0.5, originY: 0.5 }}>
                  <motion.g
                    animate={reduce ? undefined : (BODY[face.body] as never)}
                    style={{ transformBox: "fill-box", originX: 0.5, originY: 1 }}
                  >
                    <circle cx={60} cy={70} r={50} fill="url(#byte-glow)" />

                    {/* antenna — the "AI" signal: green while it talks or thinks, rose when smitten */}
                    <motion.g style={{ x: antX, y: antY, rotate: antR, transformOrigin: "60px 37px" }}>
                      <path d="M60 37 C60 29 64 25 66 21" fill="none" stroke="#0b6d86" strokeWidth={3} strokeLinecap="round" />
                      <motion.circle
                        cx={66}
                        cy={18.5}
                        r={4.2}
                        fill={mood === "think" || talking ? "#10b981" : mood === "love" ? ROSE : "#67e8f9"}
                        style={fillBox}
                        animate={mood === "think" || talking ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                        transition={{ duration: 0.8, repeat: mood === "think" || talking ? Infinity : 0 }}
                      />
                    </motion.g>

                    {/* body: a soft bean, lit from the top left */}
                    <path
                      d="M60 37 C86 37 98 53 98 73 C98 93 82 105 60 105 C38 105 22 93 22 73 C22 53 34 37 60 37Z"
                      fill="url(#byte-body)"
                      stroke="rgba(255,255,255,0.4)"
                      strokeWidth={1}
                    />
                    <motion.g style={{ x: shineX }}>
                      <ellipse cx={43} cy={50} rx={10} ry={5.5} fill="#fff" opacity={0.5} transform="rotate(-26 43 50)" />
                    </motion.g>
                    <ellipse cx={60} cy={101} rx={22} ry={3.4} fill="#04323f" opacity={0.18} />

                    {/* cheeks */}
                    <motion.g
                      animate={{ opacity: face.blush * 0.65 }}
                      transition={{ duration: 0.3 }}
                      style={{ x: cheekX, y: cheekY }}
                    >
                      <motion.ellipse cx={37} cy={80} rx={6.2} ry={3.3} fill={ROSE} style={{ transformOrigin: "37px 80px", scaleX: cheekLS }} />
                      <motion.ellipse cx={83} cy={80} rx={6.2} ry={3.3} fill={ROSE} style={{ transformOrigin: "83px 80px", scaleX: cheekRS }} />
                    </motion.g>

                    {/* the face turns with the gaze: slides toward the look, foreshortens near the rim */}
                    <motion.g
                      style={{
                        x: faceX,
                        y: faceY,
                        scaleX: faceSX,
                        scaleY: faceSY,
                        transformOrigin: "60px 72px",
                      }}
                    >
                      <BrowsPart brows={face.brows} />
                      <EyesPart eyes={face.eyes} blink={blink} />
                      <MouthPart mouth={mouth} />
                    </motion.g>

                    <Arm side="l" angle={ARMS[arms].l} dur={ARMS[arms].dur} />
                    <Arm side="r" angle={ARMS[arms].r} dur={ARMS[arms].dur} />
                  </motion.g>
                </motion.g>
              </motion.g>
              {!reduce && !say && !tucked && <Aura mood={mood} />}
              {particles.map((p) => (
                <ParticleView key={p.id} p={p} done={() => setParticles((all) => all.filter((q) => q.id !== p.id))} />
              ))}
            </motion.g>
          </svg>
        </button>

        {/* tuck it away: always one click from gone, never in the way */}
        {!tucked && !perch && (
          <button
            type="button"
            aria-label="Tuck the page guide away"
            onClick={tuck}
            className={`absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-black/85 text-[13px] leading-none text-white/90 transition-opacity hover:border-[var(--gold)] hover:text-white focus-visible:opacity-100 ${showClose ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
          >
            ×
          </button>
        )}
      </motion.div>

      <AnimatePresence>
        {shown && say && !reduce && !tucked && (
          <ThoughtCloud key={say.id} text={say.text} side={perch ? "right" : "up"} alignRight={alignRight} onTyped={() => setTalking(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
