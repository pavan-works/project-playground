import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { FileText, Layers, Terminal } from "lucide-react";
import { JOURNEY, type JourneyStop } from "../data";

const KIND_META: Record<JourneyStop["kind"], { label: string; Icon: typeof Layers; accent: string }> = {
  education: { label: "Education", Icon: Layers, accent: "var(--gold)" },
  work: { label: "Experience", Icon: Terminal, accent: "var(--emerald)" },
  research: { label: "Research", Icon: FileText, accent: "var(--indigo-light)" },
};

const EASE = [0.22, 1, 0.36, 1] as const;

/* ── the loss curve: noisy at the start, converging with every stop ── */

const CURVE_W = 48;
const CURVE_MID = 26;

/** Sideways position of the curve at depth t (0 = first stop, 1 = today). */
const curveX = (t: number) => {
  const noise = 17 * Math.pow(1 - t, 1.7);
  return CURVE_MID + noise * (0.62 * Math.sin(t * 61) + 0.38 * Math.sin(t * 137 + 1.3));
};

const CURVE_PATH = Array.from({ length: 221 }, (_, i) => {
  const t = i / 220;
  return `${i ? "L" : "M"}${curveX(t).toFixed(2)} ${(t * 100).toFixed(2)}`;
}).join("");

const LossCurve = ({ progress }: { progress: MotionValue<number> }) => {
  const drawn = useTransform(progress, (p) => `inset(-4px -4px ${(1 - p) * 100}% -4px)`);
  const tipX = useTransform(progress, curveX);
  const tipY = useTransform(progress, (p) => `${p * 100}%`);

  const line = (stroke: string, width: number) => (
    <svg
      viewBox={`0 0 ${CURVE_W} 100`}
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full overflow-visible"
    >
      <path
        d={CURVE_PATH}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );

  return (
    <div
      aria-hidden="true"
      className="absolute bottom-6 right-3 top-6 md:bottom-8 md:right-5 md:top-8"
      style={{ width: CURVE_W }}
    >
      {line("rgba(255,255,255,0.28)", 1)}
      <motion.div className="absolute inset-0" style={{ clipPath: drawn }}>
        {line("var(--gold)", 2)}
      </motion.div>
      <motion.span
        className="absolute left-0 -ml-[5px] -mt-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(34,211,238,0.35),0_0_18px_4px_rgba(34,211,238,0.7)]"
        style={{ x: tipX, top: tipY }}
      />
    </div>
  );
};

/* ── photos: each one rises over the last, always all the way ── */

/** Scroll only decides *which* photo is up. The rise then plays to the end by itself, so a
 *  visitor who stops anywhere sees one whole photo, never two halves. */
const Photo = ({ stop, up, still, load }: { stop: JourneyStop; up: boolean; still: boolean; load: boolean }) => (
  <motion.div
    className="absolute inset-0"
    initial={false}
    animate={{ clipPath: up ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
    transition={{ duration: still ? 0 : 0.7, ease: EASE }}
  >
    <motion.img
      src={stop.image}
      alt=""
      width={1024}
      height={1280}
      loading={load ? "eager" : "lazy"}
      decoding="async"
      className="h-full w-full object-cover"
      style={{ objectPosition: `50% ${stop.focusY ?? 50}%` }}
      initial={false}
      animate={{ scale: up ? 1 : 1.18 }}
      transition={{ duration: 0.9, ease: EASE }}
    />
  </motion.div>
);

/* ── the words for one stop ── */

const StopText = ({ stop, index, active }: { stop: JourneyStop; index: number; active: boolean }) => {
  const { label, Icon, accent } = KIND_META[stop.kind];
  return (
    <li
      aria-current={active ? "step" : undefined}
      className={`flex min-h-[320px] flex-col justify-center py-10 md:min-h-[58vh] md:py-14 pin:min-h-[calc(100svh_-_var(--head))] pin:py-8 ${index ? "border-t border-white/10" : ""}`}
    >
      <div className={`transition-opacity duration-500 ${active ? "opacity-100" : "opacity-40"}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/95">
          <span className="inline-flex items-center gap-2" style={{ color: accent }}>
            <Icon className="h-3.5 w-3.5" />
            {label}
          </span>
          <span>{stop.period}</span>
          {stop.marker && (
            <span className="rounded-full bg-white/[0.07] px-3 py-1" style={{ color: accent }}>
              {stop.marker}
            </span>
          )}
        </div>
        <h3 className="mt-5 font-headline text-3xl font-bold leading-[1.02] tracking-tighter text-white md:text-4xl lg:text-5xl">
          {stop.title}
        </h3>
        <p className="mt-3 text-sm font-medium text-white/95 md:text-base">{stop.place}</p>
        <p className="mt-5 font-display text-xl italic leading-snug md:text-2xl" style={{ color: accent }}>
          “{stop.caption}”
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--rv-muted)] md:text-[15px]">
          {stop.description}
        </p>
      </div>
    </li>
  );
};

/**
 * The Journey as a scroll: the heading and the photo hold still while the stops pass beside
 * them, one stop to a screen. The line on the photo is the loss curve from the section's
 * quote; it settles as the visitor reaches today.
 *
 * Large screens ("pin") hold the heading and photo together; smaller ones hold only the photo.
 */
export const JourneyScroll = ({ heading }: { heading: ReactNode }) => {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const photo = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  // fetch every photo as the section comes near, so none is still loading when its turn comes to rise
  const near = useInView(photo, { once: true, margin: "1500px 0px" });

  // the current stop is the one crossing the middle of the space where the words are read:
  // beside the photo when there are two columns, under it when there is one
  const findActive = () => {
    if (!photo.current || !list.current) return;
    const p = photo.current.getBoundingClientRect();
    const words = list.current.getBoundingClientRect();
    const beside = words.left >= p.right;
    const line = beside ? (p.top + p.bottom) / 2 : (p.bottom + window.innerHeight) / 2;
    const passed = Array.from(list.current.children).filter((li) => li.getBoundingClientRect().top <= line);
    setActive(Math.max(0, passed.length - 1));
  };
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", findActive);
  useEffect(() => {
    findActive();
    window.addEventListener("resize", findActive);
    return () => window.removeEventListener("resize", findActive);
  }, []);

  const progress = useSpring(0, { stiffness: 90, damping: 22 });
  useEffect(() => {
    const at = active / (JOURNEY.length - 1);
    if (reduce) progress.jump(at);
    else progress.set(at);
  }, [active, reduce, progress]);

  const year = JOURNEY[active].period.match(/\d{4}/)?.[0];

  return (
    <div className="relative z-10 px-6 [--head:252px] md:grid md:grid-cols-2 md:gap-x-12 md:px-14 lg:gap-x-20 pin:block pin:px-0 short:[--head:222px]">
      <div className="contents pin:pointer-events-none pin:sticky pin:top-0 pin:z-20 pin:block pin:h-svh">
        <div className="mb-10 md:col-span-2 md:mb-14 pin:pointer-events-auto pin:relative pin:mb-0 pin:h-[var(--head)] pin:bg-[#060606] pin:px-14 pin:pt-10 pin:after:pointer-events-none pin:after:absolute pin:after:inset-x-0 pin:after:top-full pin:after:h-6 pin:after:bg-gradient-to-b pin:after:from-[#060606] pin:after:to-transparent">
          {heading}
        </div>

        {/* on phones the words pass under the photo: cover the space above it, and fade them out just below */}
        <div className="sticky top-0 z-10 -mx-6 self-start bg-[var(--bg)] px-6 pt-[92px] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-10 after:bg-gradient-to-b after:from-[var(--bg)] after:to-transparent md:top-24 md:mx-0 md:bg-transparent md:px-0 md:pt-0 md:after:hidden pin:relative pin:top-0 pin:ml-14 pin:w-[calc(50%_-_6rem)] pin:pt-3">
          <div
            ref={photo}
            className="relative isolate h-[230px] overflow-hidden rounded-3xl border border-white/10 bg-[var(--bg)] md:h-[min(calc(100vh-8rem),680px)] md:rounded-[2rem] pin:h-[calc(100svh_-_var(--head)_-_2.25rem)]"
          >
            {JOURNEY.map((stop, i) => (
              <Photo key={stop.id} stop={stop} up={i <= active} still={!!reduce} load={near} />
            ))}

            <div className="pointer-events-none absolute inset-0 z-20">
              {/* shade only where the year and the curve sit */}
              <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-black/70 to-transparent" />
              <LossCurve progress={progress} />

              <div aria-hidden="true" className="absolute bottom-4 left-5 md:bottom-7 md:left-8">
                <div className="relative h-12 overflow-hidden font-headline text-5xl font-bold leading-none tracking-tighter text-white lg:h-20 lg:text-8xl lg:leading-[5rem]">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={year}
                      className="block"
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "-100%" }}
                      transition={{ duration: 0.5, ease: EASE }}
                    >
                      {year}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <p className="mt-1 text-xs font-medium text-white/95 md:text-sm">
                  Stop {active + 1} of {JOURNEY.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ol ref={list} className="relative pin:ml-[calc(50%_+_2.5rem)] pin:mr-14 pin:mt-[calc(var(--head)_-_100svh)]">
        {JOURNEY.map((stop, i) => (
          <StopText key={stop.id} stop={stop} index={i} active={i === active} />
        ))}
      </ol>
    </div>
  );
};
