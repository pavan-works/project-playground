/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { 
  ArrowUpRight,
  Github,
  Terminal,
  FileText,
  ExternalLink,
  X,
  ArrowLeft,
} from "lucide-react";
import { startTransition, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { PORTFOLIO_DATA, JOURNEY, JOURNEY_QUOTE, type Project, type Skill } from "./data";
import portraitCutout from "./assets/portrait-smile.webp";
import { AnimatedNav } from "./components/AnimatedNav";
import { SectionLabel } from "./components/SectionLabel";
import { JourneyScroll } from "./components/JourneyScroll";
import { Skillset } from "./components/Skillset";
import { Process } from "./components/Process";
import { ProjectVisual } from "./components/ProjectVisual";
import { WorkExperience } from "./components/WorkExperience";
import { ContactForm } from "./components/ContactForm";
import { ResumeButton, ResumeModal } from "./components/ResumeModal";
import { SoftSkills, Achievements } from "./components/SoftSkillsAchievements";
import logoGmail from "./assets/logos/gmail.svg";
import { track } from "./lib/analytics";

const Hero = () => {
  return (
    <section id="home" className="relative h-svh flex flex-col items-center justify-center pt-24 pb-8 px-6 md:px-14 overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1100px] h-[1100px] bg-[var(--gold)]/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Typographic lockup — bottom half, top layer */}
      <div className="hero-lockup absolute inset-x-0 top-[16vh] md:top-[14vh] z-30 pointer-events-none px-4">
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="font-headline font-black text-white leading-[0.85] tracking-[-0.05em] text-[9.4vw] md:text-[9.6vw] text-center whitespace-nowrap"
        >
          AI
          <span className="inline-flex items-center justify-center align-middle mx-2 md:mx-3 relative -top-[0.08em]">
            <span className="inline-flex items-center justify-center w-[0.7em] h-[0.7em] rounded-full border-[0.055em] border-white">
              <ArrowUpRight className="w-[0.42em] h-[0.42em]" strokeWidth={2.5} />
            </span>
          </span>
          Engineer
        </motion.h1>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="hero-outline hero-line2 font-headline font-black leading-[0.85] tracking-[-0.03em] md:tracking-[-0.05em] text-[5.2vw] md:text-[5.3vw] text-center whitespace-nowrap mt-[1.2vw] md:mt-[0.8vw]"
        >
          {/* on wide screens the two words sit either side of the portrait's head (see .hero-line2) */}
          <span className="hero-line2-a">&amp; Applied</span>
          <span className="hero-line2-gap"> </span>
          <span className="hero-line2-b">Researcher</span>
        </motion.h2>
      </div>

      {/* Portrait — centered, on TOP of typography (head clips text) */}
      <motion.img
        src={portraitCutout}
        alt="Solige Pullaiah"
        width={587}
        height={766}
        fetchPriority="high"
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        className="absolute bottom-16 md:bottom-14 left-1/2 -translate-x-1/2 h-[62vh] md:h-[72vh] w-auto object-contain object-bottom z-40 pointer-events-none select-none drop-shadow-[0_20px_60px_rgba(0,0,0,0.7)]"
      />

      {/* Bottom meta row */}
      <div className="absolute bottom-6 left-0 right-0 z-50 w-full px-6 md:px-14 flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="text-white/95 text-sm md:text-base font-sans"
        >
          based in {PORTFOLIO_DATA.location}.
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="flex items-center gap-4 md:gap-6 flex-wrap"
        >
          {[
            { label: "Worked at", items: ["Hrud.ai", "CodeForces"] },
            { label: "Built with", items: ["OpenAI", "Hugging Face", "Supabase"] },
          ].map((g) => (
            <div key={g.label} className="flex items-center gap-4 md:gap-6 flex-wrap">
              <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase hidden md:inline">{g.label}</span>
              {g.items.map((c) => (
                <span key={c} className="text-white/95 text-xs font-headline tracking-wide">
                  {c}
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

const ABOUT_STATS = [
  { value: "15+", label: "Systems shipped" },
  { value: "2", label: "Papers in review" },
  { value: "12%", label: "Model gain @ CodeForces" },
  { value: "∞", label: "Curiosity" },
];

const ABOUT_FOCUS = [
  { title: "RAG & Retrieval", desc: "Chunking, embeddings, hybrid search, re-ranking and grounded synthesis with citations." },
  { title: "Agentic Systems", desc: "Plan → retrieve → analyze → act workflows with tool use and durable state." },
  { title: "Applied Research", desc: "Transformer architectures, MoE adapters and multimodal alignment — evaluated properly." },
  { title: "Production ML", desc: "FastAPI services, vector stores, Docker, and pipelines that survive real traffic." },
];

const About = () => {
  const [resumeOpen, setResumeOpen] = useState(false);
  return (
  <section id="about" className="py-40 px-6 md:px-14 relative overflow-hidden">
    <div className="absolute -top-40 -left-40 w-96 h-96 bg-[var(--gold)]/10 rounded-full blur-[120px] pointer-events-none" />
    <div className="absolute bottom-0 right-0 w-[420px] h-[420px] bg-[var(--indigo)]/10 rounded-full blur-[150px] pointer-events-none" />

    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="flex items-center gap-4 mb-12"
    >
      <SectionLabel n="01" text="Profile" align="left" />
    </motion.div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-20 items-start">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="lg:col-span-7 relative"
      >
        <h2 className="text-[14.2vw] sm:text-6xl md:text-8xl font-headline font-bold mb-10 leading-[0.9] tracking-tighter bg-gradient-to-b from-white via-white to-white/40 bg-clip-text text-transparent">
          Engineering the <br />
          <span className="italic font-display font-light">Neural</span> Future
        </h2>
        <p className="text-lg md:text-xl text-white/95 leading-relaxed mb-10 font-normal max-w-2xl">
          {PORTFOLIO_DATA.summary}
        </p>

        {/* Stat strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/10 mb-12">
          {ABOUT_STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="group py-8 pr-6 border-b sm:border-b-0 border-white/10 sm:border-r last:border-r-0 sm:pl-6 first:pl-0"
            >
              <div className="text-4xl md:text-5xl font-headline font-bold tracking-tighter text-white group-hover:text-[var(--gold)] transition-colors duration-500">
                {s.value}
              </div>
              <div className="mt-2 text-[11px] font-mono uppercase tracking-[0.25em] text-white/90">{s.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => setResumeOpen(true)}
            className="group relative px-10 py-5 bg-white text-black rounded-full font-bold overflow-hidden transition-all duration-500 hover:scale-105 active:scale-95 shadow-[0_20px_40px_rgba(255,255,255,0.15)]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--gold)] to-[var(--indigo)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <span className="relative z-10 flex items-center gap-3 group-hover:text-white transition-colors duration-500 uppercase tracking-widest text-xs">
              Download Resume <ArrowUpRight className="w-5 h-5" />
            </span>
          </button>
          <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
          <a
            href="#works"
            className="text-[11px] font-mono uppercase tracking-[0.35em] text-white/95 hover:text-[var(--gold)] transition-colors"
          >
            See the work →
          </a>
        </div>
      </motion.div>

      <div className="lg:col-span-5 relative space-y-6">
        {/* Identity panel */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="glass-panel p-10 rounded-[2.5rem] border border-white/5 relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--gold)]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          <div className="relative flex items-center justify-between mb-8">
            <h3 className="text-2xl font-headline font-bold tracking-tight">Identity</h3>
            <span className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] text-[var(--emerald)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--emerald)] animate-pulse" /> Open to work
            </span>
          </div>
          <div className="relative divide-y divide-white/5">
            {[
              ["Location", PORTFOLIO_DATA.location],
              ["Current Role", PORTFOLIO_DATA.role],
              ["Focus", "End-to-end ML & RAG Architectures"],
              ["Also known as", PORTFOLIO_DATA.alias],
            ].map(([k, v]) => (
              <div key={k as string} className="flex items-baseline justify-between gap-6 py-4">
                <span className="text-[11px] font-mono text-white/90 tracking-[0.25em] uppercase shrink-0">{k}</span>
                <span className="text-base md:text-lg font-normal text-right">{v}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Focus areas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ABOUT_FOCUS.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 + i * 0.07 }}
              className="group relative p-6 rounded-3xl bg-[var(--rv-card)] border border-white/5 hover:border-[var(--gold)]/40 transition-all duration-500 hover:-translate-y-1"
            >
              <span className="text-[11px] font-mono text-white/90 tracking-[0.3em]">0{i + 1}</span>
              <h4 className="mt-3 text-lg font-headline font-bold tracking-tight text-[var(--gold)] group-hover:text-[var(--gold-light)] transition-colors">
                {f.title}
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-[var(--rv-muted)] font-normal">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  </section>
  );
};

const Experience = () => {
  // on large screens JourneyScroll holds this heading in place while the stops scroll under it
  const heading = (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-6 flex items-center gap-4"
      >
        <SectionLabel n="03" text="The Journey" align="left" />
      </motion.div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-end pin:items-start pin:gap-20">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="font-headline text-5xl md:text-6xl font-bold leading-[0.9] tracking-tighter text-white lg:max-xl:text-5xl short:text-5xl"
        >
          Every stop
          <br />
          shaped{" "}
          <span className="font-display italic text-[var(--gold)]">who I am.</span>
        </motion.h2>

        <motion.blockquote
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="border-l border-[var(--emerald)]/40 pl-6"
        >
          <p className="font-display text-2xl md:text-3xl italic leading-snug text-white/92 lg:max-xl:text-xl short:text-2xl">
            “{JOURNEY_QUOTE.text}”
          </p>
          <footer className="mt-5 max-w-xl text-sm font-normal leading-relaxed text-[var(--rv-muted)] pin:mt-2">
            {JOURNEY_QUOTE.caption}
          </footer>
        </motion.blockquote>
      </div>

      <div className="mt-10 flex items-center gap-6 font-mono text-[11px] uppercase tracking-[0.3em] text-white/95 pin:absolute pin:bottom-4 pin:mt-0">
        <span>{JOURNEY.length} stops</span>
        <span className="h-px w-8 bg-white/15" />
        <span>2010 → now</span>
      </div>
    </>
  );

  return (
    <section id="journey" className="relative overflow-clip bg-white/[0.01] py-28 md:py-36 pin:pt-0 pin:pb-20">
      <div className="absolute inset-0 dot-pattern opacity-10" />
      <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <JourneyScroll heading={heading} />
    </section>
  );
};
const StackCard = ({ skill, idx }: { skill: Skill; idx: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: idx * 0.04 }}
    className="group relative rounded-2xl p-[1px] cursor-crosshair transition-transform duration-500 hover:-translate-y-1.5"
    style={{
      background:
        "linear-gradient(160deg, rgba(52,211,153,0.75) 0%, rgba(255,255,255,0.22) 35%, rgba(255,255,255,0.18) 60%, rgba(250,204,21,0.70) 100%)",
    }}
  >
    <div className="relative h-full w-full rounded-2xl bg-[#1a222c]/95 flex flex-col items-center justify-center gap-4 py-8 px-4 overflow-hidden">
      {/* hover glow */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_50%_0%,rgba(52,211,153,0.28),transparent_70%)]" />
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-24 h-16 bg-yellow-400/25 blur-2xl opacity-80 group-hover:opacity-100 transition-opacity duration-500" />

      <div className="relative w-14 h-14 md:w-16 md:h-16 rounded-xl bg-[var(--stack-icon-surface)] border border-[var(--stack-icon-border)] flex items-center justify-center transition-all duration-500 group-hover:border-[var(--border-hover)] group-hover:scale-105">
        {skill.imageUrl ? (
          <img
            src={skill.imageUrl}
            alt={skill.name}
            width={skill.name === "LangChain" ? 250 : 44}
            height={skill.name === "LangChain" ? 127 : 44}
            loading="lazy"
            className={`${skill.name === "LangChain" ? "w-full h-auto p-0.5" : "w-10 h-10 md:w-11 md:h-11"} object-contain `}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-8 h-8 bg-white/10 rounded-lg animate-pulse" />
        )}
      </div>
      <h3 className="relative text-[11px] md:text-xs font-mono tracking-wider text-[var(--stack-label)] group-hover:text-[var(--text)] transition-colors text-center leading-tight">
        {skill.name}
      </h3>
    </div>
  </motion.div>
);

const Expertise = () => {
  return (
    <section id="expertise" className="py-40 bg-[var(--bg)] relative overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-[0.1]" />
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

      {/* decorative circuit lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.15]" preserveAspectRatio="none" viewBox="0 0 100 100">
        <path d="M0,20 L35,20 L50,45 L100,45" fill="none" stroke="rgba(250,204,21,0.4)" strokeWidth="0.15" />
        <path d="M0,80 L30,80 L45,60 L100,60" fill="none" stroke="rgba(250,204,21,0.3)" strokeWidth="0.15" />
        <circle cx="50" cy="45" r="0.5" fill="rgba(250,204,21,0.9)" />
        <circle cx="45" cy="60" r="0.5" fill="rgba(250,204,21,0.9)" />
      </svg>

      <div className="w-full px-6 md:px-14 relative z-10">
        <Skillset />

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4 md:gap-5 mb-24">
          {PORTFOLIO_DATA.techStack.map((skill, idx) => (
            <StackCard key={skill.id} skill={skill} idx={idx} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h3 className="font-mono text-xl md:text-2xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-200 drop-shadow-[0_0_20px_rgba(250,204,21,0.35)]">
            APIs &amp; AI Tools
          </h3>
        </motion.div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4 md:gap-5">
          {PORTFOLIO_DATA.aiTools.map((skill, idx) => (
            <StackCard key={skill.id} skill={skill} idx={idx} />
          ))}
        </div>
      </div>
    </section>
  );
};

const ProjectCard = ({
  item,
  accent,
  onOpen,
  index = 0,
}: {
  item: Project;
  accent: "gold" | "emerald";
  onOpen: (p: Project) => void;
  index?: number;
}) => {
  const accentVar = accent === "gold" ? "var(--gold)" : "var(--emerald)";
  return (
    <motion.button
      type="button"
      data-project-card
      onClick={() => onOpen(item)}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, delay: index * 0.08 }}
      className="group relative flex flex-col text-left bg-[var(--rv-card)] border border-white/5 rounded-[2.5rem] overflow-hidden transition-all duration-700 hover:-translate-y-2 hover:border-white/20 hover:shadow-[0_40px_80px_rgba(0,0,0,0.6)] cursor-pointer"
    >
      {/* accent glow on hover */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[100px] opacity-0 group-hover:opacity-60 transition-opacity duration-700"
        style={{ background: accentVar }}
      />
      <div className={`relative shrink-0 overflow-hidden ${item.visual ? "h-64 md:h-72" : "aspect-video"}`}>
        {item.visual ? (
          <ProjectVisual kind={item.visual} className="absolute inset-0 pt-14 md:pt-9" />
        ) : (
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-40 grayscale group-hover:grayscale-0 group-hover:opacity-80"
          />
        )}
        {!item.visual && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--rv-card)] via-transparent to-transparent" />}
        <div className="absolute top-5 left-6 md:top-8 md:left-8 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: accentVar }} />
          <span className="text-[11px] font-mono text-white/90 tracking-[0.3em] uppercase">
            {item.category}
          </span>
        </div>
        {!item.visual && (
          <span className="absolute bottom-6 left-8 font-headline font-bold text-6xl leading-none text-white/35 group-hover:text-white/90 transition-colors duration-500">
            0{index + 1}
          </span>
        )}
        <div
          className="absolute top-3 right-4 md:top-6 md:right-6 w-9 h-9 md:w-11 md:h-11 rounded-full glass-panel border border-white/10 flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-45"
          style={{ background: `${accent === "gold" ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)"}` }}
        >
          <ArrowUpRight className="w-4 h-4 md:w-5 md:h-5 text-white" />
        </div>
      </div>
      <div className="relative p-6 sm:p-10 md:p-12 pt-6 sm:pt-6 md:pt-6 flex flex-col h-full">
        <h3
          className="text-3xl sm:text-4xl md:text-5xl font-headline font-bold tracking-tighter mb-3 leading-none transition-colors duration-500"
        >
          {item.visual && (
            <span
              className="mr-3 font-headline font-extrabold italic text-transparent"
              style={{ WebkitTextStroke: "1.5px rgba(255,255,255,0.3)" }}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
          {item.title}
        </h3>
        {item.subtitle && (
          <p className="text-[var(--rv-muted)] text-sm font-normal leading-relaxed mb-6">
            {item.subtitle}
          </p>
        )}
        {item.tags && item.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {item.tags.map((t) => (
              <span
                key={t}
                className="text-[11px] font-mono uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border border-white/10 text-white/95 group-hover:border-white/20 transition-colors"
              >
                {t}
              </span>
            ))}
          </div>
        )}
        {item.metrics && item.metrics.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6 max-[359px]:grid-cols-1">
            {item.metrics.slice(0, 3).map((m) => (
              <div key={m.label} className="min-w-0 rounded-2xl bg-white/[0.03] border border-white/5 px-2.5 sm:px-3 py-3">
                <div className="text-sm md:text-base font-headline font-bold break-words" style={{ color: accentVar }}>{m.value}</div>
                <div className="text-[11px] font-mono uppercase tracking-[0.04em] sm:tracking-[0.2em] text-white/90 mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-4 mt-auto pt-6 border-t border-white/5">
          <span
            className="text-[11px] font-mono tracking-[0.3em] uppercase transition-transform duration-500 group-hover:translate-x-1"
            style={{ color: accentVar }}
          >
            View Case Study →
          </span>
          {item.year && (
            <span className="ml-auto text-[11px] font-mono text-white/90 tracking-widest">
              {item.year}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
};

const DetailModal = ({
  item,
  onClose,
  accent,
}: {
  item: Project | null;
  onClose: () => void;
  accent: "gold" | "emerald";
}) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!item) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      // keep keyboard focus inside the dialog (close bar + panel)
      const focusables = Array.from(
        document.querySelectorAll<HTMLElement>(
          "[data-detail-modal] a[href], [data-detail-modal] button:not([disabled])",
        ),
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const inside = focusables.includes(document.activeElement as HTMLElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 50);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [item, onClose]);

  const accentVar = accent === "gold" ? "var(--gold)" : "var(--emerald)";
  const accentSoft = accent === "gold" ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)";

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          key="bar"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          data-detail-modal
          className="pointer-events-none fixed inset-x-0 top-0 z-[120] flex items-start justify-between p-3 md:p-6"
        >
          <button
            type="button"
            onClick={onClose}
            className="group pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/70 px-4 py-2.5 font-mono text-xs tracking-wider text-white shadow-lg backdrop-blur-md transition-all hover:border-white/60 hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span className="hidden sm:inline">Back to Works</span>
            <span className="sm:hidden">Back</span>
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white shadow-lg backdrop-blur-md transition-all hover:bg-white hover:text-black"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </motion.div>
      )}
      {item && (
        <motion.div
          key="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
          data-detail-modal
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xl flex items-start justify-center overflow-y-auto px-4 pb-10 pt-16 md:py-16"
        >
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={item.title}
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-5xl bg-[var(--rv-card)] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-[0_60px_120px_rgba(0,0,0,0.7)]"
          >

            {/* Hero: animated visual first (fully visible), then the title block */}
            {item.visual ? (
              <div>
                <ProjectVisual kind={item.visual} className="h-64 w-full border-b border-white/10 sm:h-72 md:h-80" />
                <div className="px-8 pt-8 md:px-12 md:pt-10">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="h-2 w-2 animate-pulse rounded-full" style={{ background: accentVar }} />
                    <span className="font-mono text-[11px] uppercase tracking-[0.4em]" style={{ color: accentVar }}>
                      {item.category}
                    </span>
                  </div>
                  <h2 className="font-headline text-4xl font-black leading-none tracking-tighter md:text-6xl">
                    {item.title}
                  </h2>
                  {item.subtitle && (
                    <p className="mt-4 max-w-2xl text-base font-normal text-white/95 md:text-lg">{item.subtitle}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative aspect-[21/9] min-h-[22rem] overflow-hidden">
                <img src={item.image} alt={item.title} className="h-full w-full object-cover opacity-60" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--rv-card)] via-[var(--rv-card)]/40 to-transparent" />
                <div className="absolute bottom-8 left-8 right-8 md:left-12 md:right-12">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="h-2 w-2 animate-pulse rounded-full" style={{ background: accentVar }} />
                    <span className="font-mono text-[11px] uppercase tracking-[0.4em]" style={{ color: accentVar }}>
                      {item.category}
                    </span>
                  </div>
                  <h2 className="font-headline text-4xl font-black leading-none tracking-tighter md:text-6xl">
                    {item.title}
                  </h2>
                  {item.subtitle && (
                    <p className="mt-4 max-w-2xl text-base font-normal text-white/95 md:text-lg">{item.subtitle}</p>
                  )}
                </div>
              </div>
            )}

            {/* Content */}
            <div className="p-8 md:p-12 grid grid-cols-1 md:grid-cols-3 gap-10">
              <div className="md:col-span-2 space-y-10">
                {item.overview && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">Overview</span>
                    <p className="mt-4 text-white/95 leading-relaxed text-base md:text-lg font-normal">
                      {item.overview}
                    </p>
                  </div>
                )}

                {item.highlights && item.highlights.length > 0 && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">
                      Key Highlights
                    </span>
                    <ul className="mt-4 space-y-3">
                      {item.highlights.map((h, i) => (
                        <li key={i} className="flex gap-4 text-white/95 leading-relaxed">
                          <span
                            className="mt-2 shrink-0 w-2 h-2 rounded-full"
                            style={{ background: accentVar }}
                          />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.metrics && item.metrics.length > 0 && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">Results</span>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {item.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center"
                        >
                          <div className="font-headline text-2xl md:text-3xl font-bold" style={{ color: accentVar }}>
                            {m.value}
                          </div>
                          <div className="mt-2 text-[11px] font-mono text-white/95 tracking-widest uppercase">
                            {m.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="space-y-8">
                {item.role && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">Role</span>
                    <p className="mt-3 text-white/90 text-sm leading-relaxed">{item.role}</p>
                  </div>
                )}
                {item.year && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">Timeline</span>
                    <p className="mt-3 text-white/90 text-sm">{item.year}</p>
                  </div>
                )}
                {item.tech && item.tech.length > 0 && (
                  <div>
                    <span className="text-[11px] font-mono text-white/90 tracking-[0.4em] uppercase">Stack</span>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.tech.map((t) => (
                        <span
                          key={t}
                          className="px-3 py-1.5 rounded-full text-[11px] font-mono tracking-widest uppercase text-white/95 border"
                          style={{ borderColor: accentSoft, background: accentSoft }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 pt-4">
                  {item.github && (
                    <a
                      href={item.github}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between gap-3 px-5 py-4 rounded-full border border-white/10 hover:border-white/40 transition-colors"
                    >
                      <span className="flex items-center gap-3 text-sm font-mono tracking-widest uppercase text-white/90">
                        <Github className="w-4 h-4" /> GitHub
                      </span>
                      <ExternalLink className="w-4 h-4 text-white/95 group-hover:text-white transition-colors" />
                    </a>
                  )}
                  {item.paperUrl && (
                    <a
                      href={item.paperUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between gap-3 px-5 py-4 rounded-full border transition-colors"
                      style={{ borderColor: accentSoft }}
                    >
                      <span className="flex items-center gap-3 text-sm font-mono tracking-widest uppercase" style={{ color: accentVar }}>
                        <FileText className="w-4 h-4" /> Read Paper
                      </span>
                      <ExternalLink className="w-4 h-4" style={{ color: accentVar }} />
                    </a>
                  )}
                </div>
              </aside>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

const Works = () => {
  const [openProject, setOpenProjectRaw] = useState<Project | null>(null);
  const [openPaper, setOpenPaperRaw] = useState<Project | null>(null);
  // count a case study when it is opened (not when it is closed)
  const setOpenProject = (p: Project | null) => {
    if (p) track("case_study_open", { project: p.title });
    setOpenProjectRaw(p);
  };
  const setOpenPaper = (p: Project | null) => {
    if (p) track("case_study_open", { project: p.title });
    setOpenPaperRaw(p);
  };

  return (
  <section id="works" className="py-40 px-6 md:px-14 relative isolate overflow-hidden">
    {/* ambient glow: -z-10 inside the isolated section, so it stays behind the text */}
    <div className="absolute top-0 right-0 -z-10 w-[600px] h-[600px] bg-[var(--emerald)]/5 rounded-full blur-[150px] pointer-events-none" />
    
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="mb-24 flex flex-col items-center text-center"
    >
      <SectionLabel n="06" text="Portfolio" align="center" />
      <h2 className="mt-6 bg-gradient-to-b from-white via-white to-white/40 bg-clip-text font-headline text-[clamp(1.5rem,7.6vw,4.5rem)] font-extrabold leading-[0.98] tracking-tight text-transparent pb-[0.16em]">
        Selected Works
      </h2>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/95 md:text-lg">
        A curated collection of neural artifacts and computational experiments executed with absolute precision.
      </p>
    </motion.div>

    {/* Engineering Projects Section */}
    <div className="mb-32">
      <div className="flex items-center gap-4 mb-12">
        <span className="text-[var(--gold)] font-mono text-xs tracking-[0.4em] uppercase">Engineering Projects</span>
        <div className="h-px flex-1 bg-gradient-to-r from-[var(--gold)]/30 to-transparent" />
        <span className="text-[11px] font-mono text-white/90 tracking-[0.3em]">
          {String(PORTFOLIO_DATA.projects.length).padStart(2, "0")} ITEMS
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {PORTFOLIO_DATA.projects.map((project, i) => (
          <ProjectCard key={project.id} index={i} item={project as Project} accent="gold" onOpen={setOpenProject} />
        ))}
      </div>
    </div>

    {/* Research Papers Section */}
    <div>
      <div className="flex items-center gap-4 mb-12">
        <span className="text-[var(--emerald)] font-mono text-xs tracking-[0.4em] uppercase">Research Publications</span>
        <div className="h-px flex-1 bg-gradient-to-r from-[var(--emerald)]/30 to-transparent" />
        <span className="text-[11px] font-mono text-white/90 tracking-[0.3em]">
          {String(PORTFOLIO_DATA.researchPapers.length).padStart(2, "0")} ITEMS
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {PORTFOLIO_DATA.researchPapers.map((paper, i) => (
          <ProjectCard key={paper.id} index={i} item={paper as Project} accent="emerald" onOpen={setOpenPaper} />
        ))}
      </div>
    </div>
    <DetailModal item={openProject} onClose={() => setOpenProject(null)} accent="gold" />
    <DetailModal item={openPaper} onClose={() => setOpenPaper(null)} accent="emerald" />
  </section>
  );
};

// Who I am, written as a small, runnable Python file: beliefs and what shaped them, no projects.
// Lines stay within 41 characters so the code never needs sideways scrolling on a phone.
type CodeToken = [string, string?];
const KW = "text-[var(--indigo-light)]";
const NAME = "text-[var(--gold)]";
const STR = "text-[var(--emerald)]";
const CMT = "text-[var(--rv-muted)]/90";
const PROFILE_CODE: CodeToken[][] = [
  [["from", KW], [" life "], ["import", KW], [" lessons"]],
  [[""]],
  [["class", KW], [" "], ["SoligePullaiah", NAME], [":"]],
  [["    "], ['"""Think clearly. Plan. Then act."""', STR]],
  [[""]],
  [["    "], ["# what I believe", CMT]],
  [["    beliefs = ["]],
  [["        "], ['"Ask why before how"', STR], [","]],
  [["        "], ['"A good plan saves time"', STR], [","]],
  [["        "], ['"Listen first, then lead"', STR], [","]],
  [["        "], ['"If it is clear, it is kind"', STR], [","]],
  [["        "], ['"Every mistake is a lesson"', STR], [","]],
  [["    ]"]],
  [[""]],
  [["    "], ["# what shaped me", CMT]],
  [["    path = ["], ['"School"', STR], [", "], ['"Intermediate"', STR], [","]],
  [["            "], ['"B.Tech"', STR], [", "], ['"Today"', STR], ["]"]],
  [[""]],
  [["    "], ["def", KW], [" "], ["introduce", NAME], ["(self):"]],
  [["        "], ["for", KW], [" stage "], ["in", KW], [" self.path:"]],
  [["            print(stage, lessons[stage])"]],
  [[""]],
  [["SoligePullaiah", NAME], ["().introduce()"]],
];

// What the file prints: my story, one lesson per stage.
const PROFILE_OUTPUT: [stage: string, lesson: string][] = [
  ["School", "I found my voice. Speaking in public taught me that a clear idea needs clear words."],
  ["Intermediate", "I learned to lead by listening: many viewpoints, one shared goal."],
  ["B.Tech", "I found my field in AI, and learned to turn theory into answers for real problems."],
  ["Today", "I ask why, make a plan, then build. And I bring my team along."],
];

const CodeSnippet = () => (
  <section className="py-24 px-4 md:py-32 md:px-8 bg-white/5 overflow-hidden">
    <div className="max-w-5xl mx-auto">
      <div className="glass-panel rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
        <div className="bg-white/5 px-6 py-4 border-b border-white/5 flex justify-between items-center">
          <div className="flex gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/40" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/40" />
          </div>
          <span className="text-[11px] font-mono text-[var(--rv-muted)]/90 tracking-widest">solige_pullaiah.py</span>
          <Terminal className="w-3.5 h-3.5 text-[var(--rv-muted)]/90" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]">
          <div className="overflow-x-auto p-5 font-code text-xs leading-[1.75] md:px-10 md:py-8 md:text-sm md:leading-[1.6]">
            <pre className="font-code text-[var(--rv-muted)]">
              <code className="font-code">
                {PROFILE_CODE.map((line, i) => (
                  <div key={i} className="whitespace-pre">
                    {line.map(([text, cls], j) => (
                      <span key={j} className={cls}>
                        {text}
                      </span>
                    ))}
                    {line.length === 1 && line[0][0] === "" ? "\u00a0" : null}
                  </div>
                ))}
              </code>
            </pre>
          </div>
          <div className="flex flex-col border-t border-white/10 bg-black/40 p-5 font-code text-xs md:px-10 md:py-8 md:text-sm lg:border-l lg:border-t-0">
            <p className="text-white">
              <span className="text-[var(--gold)]">$ </span>python solige_pullaiah.py
            </p>
            <dl className="mt-5 flex flex-1 flex-col justify-between">
              {PROFILE_OUTPUT.map(([stage, lesson]) => (
                <div key={stage} className="grid flex-1 grid-cols-[5.75rem_1fr] content-center gap-x-3 border-t border-white/10 py-3 leading-relaxed md:grid-cols-[7rem_1fr]">
                  <dt className="text-[var(--rv-muted)]">{stage}</dt>
                  <dd className={stage === "Today" ? "font-medium text-[var(--gold)]" : "text-white"}>{lesson}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const CONTACT_LINKS = [
  {
    label: "Mail",
    value: "pulipavan696@gmail.com",
    href: "mailto:pulipavan696@gmail.com",
    logo: logoGmail,
    hint: "Fastest way to reach me",
  },
  {
    label: "LinkedIn",
    value: "in/solige-pullaiah",
    href: "https://www.linkedin.com/in/solige-pullaiah-478462270",
    logo: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/linkedin/linkedin-original.svg",
    hint: "Professional timeline",
  },
  {
    label: "GitHub",
    value: "@puli-pro",
    href: "https://github.com/puli-pro",
    logo: "https://cdn.simpleicons.org/github/FFFFFF",
    hint: "Where the code lives",
  },
];

const Contact = () => (
  <section id="contact" className="py-40 px-6 md:px-14 relative overflow-hidden">
    {/* Ambient glows */}
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-[var(--indigo)]/10 rounded-full blur-[160px] pointer-events-none" />
    <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[var(--emerald)]/5 rounded-full blur-[150px] pointer-events-none" />

    {/* Giant watermark */}
    <motion.span
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.5 }}
      className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[26vw] leading-none font-display italic font-black text-white/[0.025] whitespace-nowrap pointer-events-none select-none"
    >
      hello
    </motion.span>

    <div className="relative flex flex-col items-center text-center mb-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="w-full"
      >
        <SectionLabel n="09" text="Get In Touch" align="center" className="mb-8" />
        <h2 className="mb-10 bg-gradient-to-b from-white via-white to-white/40 bg-clip-text font-headline text-[clamp(1.5rem,7.6vw,4.5rem)] font-extrabold leading-[0.98] tracking-tight text-transparent pb-[0.16em]">
          Let's Build Something
        </h2>

        <div className="mx-auto flex max-w-2xl items-center gap-6 lg:max-w-5xl">
          <span className="hidden lg:block h-px flex-1 bg-gradient-to-r from-transparent to-white/15" />
          <p className="text-[var(--rv-muted)] text-base md:text-lg leading-relaxed lg:shrink-0 text-center text-balance">
            Open to AI/ML internships, full-time roles, freelance projects &amp; meaningful collaborations.
          </p>
          <span className="hidden lg:block h-px flex-1 bg-gradient-to-l from-transparent to-white/15" />
        </div>
        <div className="mt-8 flex justify-center">
          <ResumeButton
            label="View & download resume"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/60 bg-[var(--gold)]/10 px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white transition-all hover:-translate-y-0.5 hover:bg-[var(--gold)] hover:text-black"
          />
        </div>
      </motion.div>
    </div>

    <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-6">
      {CONTACT_LINKS.map((c, i) => (
        <motion.a
          key={c.label}
          href={c.href}
          target={c.href.startsWith("mailto:") ? undefined : "_blank"}
          rel="noreferrer"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="group relative border border-white/25 bg-white/[0.08] backdrop-blur-sm rounded-2xl px-6 xl:px-8 py-6 overflow-hidden transition-all duration-500 hover:border-[var(--gold)]/50 hover:bg-white/[0.12] hover:-translate-y-1.5"
        >
          {/* Hover glow */}
          <div className="absolute -top-20 -right-20 w-52 h-52 bg-[var(--gold)]/10 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          <div className="relative flex items-center gap-4">
            <span className="shrink-0 w-14 h-14 rounded-xl border border-white/30 bg-white/15 flex items-center justify-center p-0 overflow-hidden group-hover:border-[var(--gold)]/40 group-hover:scale-105 transition-all duration-300">
              <img
                src={c.logo}
                alt={c.label}
                width={56}
                height={56}
                loading="lazy"
                className="w-full h-full object-contain p-1"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="min-w-0 text-[15px] sm:text-lg lg:text-base 2xl:text-lg font-headline font-bold tracking-tight text-white group-hover:text-[var(--gold)] transition-colors break-words text-left">
              {/* if the address must wrap, wrap it before the @ */}
              {c.value.split(/(?=@)/).map((part, i) => (
                <span key={part}>
                  {i > 0 && <wbr />}
                  {part}
                </span>
              ))}
            </span>
            <ArrowUpRight className="ml-auto w-4 h-4 shrink-0 text-white/90 group-hover:text-[var(--gold)] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300" />
          </div>

          <span className="relative block mt-3 text-[11px] font-mono tracking-[0.3em] uppercase text-white/95 group-hover:text-white transition-colors">
            {c.label} : {c.hint}
          </span>
        </motion.a>
      ))}
    </div>

    <ContactForm />
  </section>
);

const Footer = () => (
  <footer className="py-32 px-6 md:px-14 border-t border-white/5 relative overflow-hidden">
    <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[var(--gold)]/5 rounded-full blur-[150px] -z-10" />
    <div className="w-full flex flex-col md:flex-row justify-between items-start gap-24">
      <div className="flex flex-col gap-10">
        <div className="flex items-center gap-6">
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
            <span className="text-black font-headline font-bold text-sm">SP</span>
          </div>
          <h3 className="text-3xl font-headline font-bold tracking-tighter">Solige Pullaiah</h3>
        </div>
        <p className="max-w-sm text-white/90 text-[13px] md:text-sm font-mono tracking-[0.04em] leading-relaxed">
          © 2026 Solige Pullaiah / AI Portfolio. All neural rights reserved. Designed for the future of intelligence.
        </p>
        <p className="text-[var(--gold-light)] text-base font-display italic">Thank you for visiting my portfolio ✦</p>
      </div>

      <div className="grid grid-cols-2 gap-12 sm:gap-24">
        <div className="flex flex-col gap-6">
          <span className="text-[11px] font-mono text-white/95 tracking-widest uppercase">Navigation</span>
          <div className="flex flex-col gap-2 text-sm font-mono tracking-widest uppercase text-white/92 [&>a]:py-1">
            <a href="#home" className="hover:text-[var(--gold)] transition-colors">Home</a>
            <a href="#about" className="hover:text-[var(--gold)] transition-colors">About</a>
            <a href="#experience" className="hover:text-[var(--gold)] transition-colors">Experience</a>
            <a href="#expertise" className="hover:text-[var(--gold)] transition-colors">Expertise</a>
            <a href="#works" className="hover:text-[var(--gold)] transition-colors">Works</a>
            <a href="#contact" className="hover:text-[var(--gold)] transition-colors">Contact</a>
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <span className="text-[11px] font-mono text-white/95 tracking-widest uppercase">Connect</span>
          <div className="flex flex-col gap-2 text-sm font-mono tracking-widest uppercase text-white/92 [&>a]:py-1">
            <a href="https://www.linkedin.com/in/solige-pullaiah-478462270" target="_blank" rel="noreferrer" className="hover:text-[var(--gold)] transition-colors">LinkedIn</a>
            <a href="https://x.com/puli_pullaiah" target="_blank" rel="noreferrer" className="hover:text-[var(--gold)] transition-colors">Twitter</a>
            <a href="https://github.com/puli-pro" target="_blank" rel="noreferrer" className="hover:text-[var(--gold)] transition-colors">Github</a>
            <a href="mailto:pulipavan696@gmail.com" className="hover:text-[var(--gold)] transition-colors">Email</a>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-6 self-end">
        <span className="text-[11px] font-mono text-[var(--gold)] tracking-[0.5em] uppercase">Status: Available</span>
        <div className="flex items-center gap-4 border border-white/10 px-6 py-3 rounded-full bg-white/5 backdrop-blur-sm">
          <div className="w-2 h-2 bg-[var(--emerald)] rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
          <span className="text-[11px] font-mono text-white/90 uppercase tracking-widest">Hyderabad, India / Remote</span>
        </div>
      </div>
    </div>
  </footer>
);

export default function PortfolioLanding() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setLoading(false)), 2000);
    return () => clearTimeout(timer);
  }, []);

  // The sections mount after the splash, too late for the browser's own jump to /#contact,
  // so go there once they exist.
  useEffect(() => {
    if (loading || window.location.hash.length < 2) return;
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
  }, [loading]);

  if (loading) {
    return (
      <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 bg-[var(--bg)] flex flex-col items-center justify-center z-[100] overflow-hidden px-4">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-[var(--gold)]/5 rounded-full blur-[140px] pointer-events-none" />

        {/* Port f olio lockup: the words slide in already visible, so there is something to see (and for
            PageSpeed to time) from the first frame */}
        <div className="relative flex items-center justify-center h-[220px] md:h-[380px] w-full max-w-[1400px]">
          <motion.h1
            initial={{ x: -60 }}
            animate={{ x: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="text-[90px] md:text-[280px] font-display italic font-black text-white leading-none tracking-tighter absolute left-1/2 -translate-x-full -translate-y-[18%]"
          >
            Port
          </motion.h1>
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="z-30 absolute left-1/2 -translate-x-[42%] translate-y-[20%] text-[130px] md:text-[500px] font-script italic text-[var(--gold)] leading-none drop-shadow-[0_0_80px_rgba(34,211,238,0.5)]"
          >
            f
          </motion.span>
          <motion.h1
            initial={{ x: 60 }}
            animate={{ x: 0 }}
            transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-[90px] md:text-[280px] font-display italic font-black text-white leading-none tracking-tighter absolute left-1/2 translate-x-0 translate-y-[52%]"
          >
            olio
          </motion.h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="text-center z-30 mt-28 md:mt-48"
        >
          <h2 className="text-3xl md:text-6xl font-headline font-bold tracking-tighter mb-4 flex items-baseline justify-center gap-4">
            <span className="text-white">{PORTFOLIO_DATA.name.split(' ')[0]}</span>
            <span className="text-white/95">{PORTFOLIO_DATA.name.split(' ')[1]}</span>
          </h2>
          <div className="flex items-center justify-center gap-6 mb-6">
            <div className="h-[1px] w-12 md:w-24 bg-white/10" />
            <p className="text-[var(--rv-muted)] font-mono text-[8px] md:text-[11px] tracking-[0.5em] uppercase max-w-2xl">
              Architecting the future of human-AI collaboration through <span className="text-[var(--gold)] font-bold">neural synthesis</span>
            </p>
            <div className="h-[1px] w-12 md:w-24 bg-white/10" />
          </div>

          <div className="mt-8 mx-auto w-48 h-[1px] bg-white/5 relative overflow-hidden">
            <motion.div
              initial={{ left: '-100%' }}
              animate={{ left: '100%' }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-y-0 w-1/2 bg-[var(--gold)]/40"
            />
          </div>
        </motion.div>
      </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-[var(--bg)] text-[var(--rv-muted)] min-h-screen selection:bg-[var(--gold)] selection:text-black">
      <a href="#main" className="skip-link">Skip to content</a>
      {/* Global vignette: first in the page and z-0, so every section and the footer paint
          above it — it darkens the background only, never the text */}
      <div className="fixed inset-0 pointer-events-none bg-radial-[circle_at_center,_transparent_0%,_var(--bg)_95%] opacity-50 z-0" />
      <AnimatedNav />
      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        <Hero />
        <About />
        <WorkExperience />
        <Experience />
        <Expertise />
        <Process />
        <Works />
        <Achievements />
        <SoftSkills />
        <CodeSnippet />
        <Contact />
      </main>
      <Footer />
      
    </div>
    </MotionConfig>
  );
}

