import { useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { track } from "../lib/analytics";
import { AlertTriangle, Check, Copy, Loader2, Phone, Send } from "lucide-react";
import { ChannelLogo, type Channel } from "./ChannelLogo";
import { CONTACT_PHONE } from "../data";

const MEDIUMS: {
  id: Channel;
  label: string;
  badge: string;
  submitLabel: string;
  helper: string;
  activeCls: string;
}[] = [
  {
    id: "email",
    label: "Email",
    badge: "→ STRAIGHT TO MY INBOX",
    submitLabel: "Send message",
    helper: "Delivered straight to my email inbox.",
    activeCls: "peer-checked:border-[var(--gold)]/70 peer-checked:bg-[var(--gold)]/15 peer-checked:text-white",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    badge: "→ OPENS WHATSAPP CHAT",
    submitLabel: "Open WhatsApp",
    helper: "Your message is typed in for you. Press send in WhatsApp.",
    activeCls: "peer-checked:border-emerald-400/70 peer-checked:bg-emerald-400/15 peer-checked:text-white",
  },
  {
    id: "sms",
    label: "SMS",
    badge: "→ OPENS MESSAGES APP",
    submitLabel: "Open Messages",
    helper: "Your message is typed in for you. Press send in your messages app.",
    activeCls: "peer-checked:border-sky-400/70 peer-checked:bg-sky-400/15 peer-checked:text-white",
  },
  {
    id: "call",
    label: "Call",
    badge: "→ DIRECT PHONE CALL",
    submitLabel: "Call now",
    helper: "Opens your phone app. No form to fill in.",
    activeCls: "peer-checked:border-[var(--indigo-light)]/70 peer-checked:bg-[var(--indigo-light)]/15 peer-checked:text-white",
  },
];

const MAX_MESSAGE = 280;
const EMAIL = "pulipavan696@gmail.com";

type Fields = { first: string; last: string; reach: string; message: string; ok: boolean };
type Errors = Partial<Record<keyof Fields, string>>;
const FIELD_IDS: Record<keyof Fields, string> = {
  first: "c-first",
  last: "c-last",
  reach: "c-reach",
  message: "c-msg",
  ok: "c-ok",
};
type Status = "idle" | "sending" | "sent" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isPhone = (v: string) => /^[+\d][\d\s().-]{5,}$/.test(v) && v.replace(/\D/g, "").length >= 7;

const isIOS = () =>
  typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);

/** sms: URI — iOS wants `&body=`, Android and others want `?body=`. */
const smsHref = (body: string) =>
  `sms:${CONTACT_PHONE.e164}${isIOS() ? "&" : "?"}body=${encodeURIComponent(body)}`;

const waHref = (body: string) =>
  `https://wa.me/${CONTACT_PHONE.e164.replace("+", "")}?text=${encodeURIComponent(body)}`;

const DIRECT: { id: Channel; label: string; value: string; href: string; hover: string }[] = [
  { id: "email", label: "Email", value: EMAIL, href: `mailto:${EMAIL}`, hover: "hover:border-[var(--gold)]/60" },
  { id: "whatsapp", label: "WhatsApp", value: "Open chat", href: waHref("Hi Pullaiah, I found you through your portfolio."), hover: "hover:border-emerald-400/60" },
  { id: "sms", label: "SMS", value: CONTACT_PHONE.display, href: `sms:${CONTACT_PHONE.e164}`, hover: "hover:border-sky-400/60" },
  { id: "call", label: "Call", value: CONTACT_PHONE.display, href: `tel:${CONTACT_PHONE.e164}`, hover: "hover:border-[var(--indigo-light)]/60" },
];

const Field = ({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="relative">
    {children}
    <label
      htmlFor={id}
      className="pointer-events-none absolute left-4 top-4 origin-left text-sm text-white/90 transition-all duration-200 peer-focus:-translate-y-3 peer-focus:scale-75 peer-focus:text-[var(--gold)] peer-[:not(:placeholder-shown)]:-translate-y-3 peer-[:not(:placeholder-shown)]:scale-75"
    >
      {label}
    </label>
    {error && (
      <p id={`${id}-err`} className="mt-1.5 text-xs text-rose-300">
        {error}
      </p>
    )}
  </div>
);

const inputCls =
  "contact-input peer w-full rounded-xl border border-white/20 bg-white/[0.06] px-4 pb-2 pt-6 text-[15px] text-white placeholder-transparent outline-none transition-colors focus:border-[var(--gold)] focus-visible:ring-2 focus-visible:ring-[var(--gold)]/60 focus:bg-white/[0.09]";

const primaryCls =
  "group inline-flex items-center gap-2.5 rounded-full bg-[var(--gold)] px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-black shadow-[0_0_30px_-6px_rgba(34,211,238,0.8)] transition-all hover:-translate-y-0.5 hover:shadow-[0_0_40px_-4px_rgba(34,211,238,1)] disabled:cursor-default disabled:opacity-70 disabled:hover:translate-y-0";

export const ContactForm = () => {
  const [medium, setMedium] = useState<Channel>("email");
  const [f, setF] = useState<Fields>({ first: "", last: "", reach: "", message: "", ok: false });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");
  const [copied, setCopied] = useState(false);
  const [company, setCompany] = useState(""); // honeypot: hidden from people, bots fill it in
  const startedAt = useRef(performance.now());

  const activeMedium = MEDIUMS.find((m) => m.id === medium) ?? MEDIUMS[0];

  const selectMedium = (next: Channel) => {
    if (status === "sending") return; // the answer on its way belongs to the email
    setMedium(next);
    if (status === "sent" || status === "error") setStatus("idle");
    setServerError("");
    setErrors({});
  };

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => {
    if (status === "sent") setStatus("idle"); // editing again starts a new message
    setF((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };

  // WhatsApp and SMS already show me the sender's number, so only email asks how to reply
  const needsReach = medium === "email";

  const composed = useMemo(() => {
    const name = `${f.first} ${f.last}`.trim() || "someone";
    const reach = needsReach && f.reach.trim() ? ` (${f.reach.trim()})` : "";
    return `Hi Pullaiah, this is ${name}${reach}. ${f.message.trim()} — via your portfolio`;
  }, [f, needsReach]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.first.trim()) e.first = "Please add your first name.";
    const reach = f.reach.trim();
    if (needsReach && !reach) e.reach = "Add an email or phone number so I can reply.";
    else if (needsReach && !(EMAIL_RE.test(reach) || isPhone(reach))) e.reach = "Enter a valid email address or phone number.";
    if (f.message.trim().length < 5) e.message = "Write a short message.";
    if (needsReach && !f.ok) e.ok = "Please tick the permission box so I can reply.";
    return e;
  };

  /** Take people straight to the field that needs fixing. */
  const focusFirstError = (e: Errors) => {
    const first = (["first", "last", "reach", "message", "ok"] as const).find((k) => e[k]);
    if (first) document.getElementById(FIELD_IDS[first])?.focus();
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (status === "sending" || status === "sent" || medium === "call") return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirstError(e);
      return;
    }

    // The visitor still has to press send there, so this counts as a contact click, not as a sent form.
    if (medium !== "email") {
      if (medium === "whatsapp") window.open(waHref(composed), "_blank", "noopener,noreferrer");
      else window.location.href = smsHref(composed);
      setStatus("sent");
      track("contact_link_click", { link: medium });
      return;
    }

    setStatus("sending");
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first: f.first,
          last: f.last,
          reach: f.reach,
          message: f.message,
          consent: f.ok,
          company,
          // time spent, not a clock time: a visitor's clock can be wrong
          elapsedMs: Math.round(performance.now() - startedAt.current),
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const out = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string; fields?: Partial<Record<string, string>> }
        | null;
      // success only when the server confirms the email service accepted the message
      if (res.ok && out?.ok) {
        setStatus("sent");
        track("contact_form_sent");
        return;
      }
      if (out?.fields) {
        const { consent, ...rest } = out.fields;
        setErrors({ ...rest, ...(consent ? { ok: consent } : {}) } as Errors);
      }
      setServerError(out?.error ?? "Your message could not be delivered right now.");
      setStatus("error");
    } catch {
      setServerError(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "You seem to be offline."
          : "Your message could not be delivered right now.",
      );
      setStatus("error");
    }
  };

  const reset = () => {
    setF({ first: "", last: "", reach: "", message: "", ok: false });
    setErrors({});
    setServerError("");
    setStatus("idle");
    startedAt.current = performance.now();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="relative mt-16 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      {/* direct channels */}
      <motion.aside
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="relative overflow-hidden rounded-3xl border border-white/20 bg-[#0b1017]/90 p-7 md:p-8"
        style={{
          backgroundImage:
            "radial-gradient(460px circle at 0% 0%, rgba(34,211,238,0.14), transparent 60%)",
        }}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.3em] text-white/90">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Reach me directly
        </span>
        <h3 className="mt-5 font-headline text-2xl font-bold leading-tight text-white md:text-3xl">
          Your message lands straight in my inbox.
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-white/95">
          The form emails me from any device, no app needed. Prefer your phone? WhatsApp, text or call me on{" "}
          <b className="whitespace-nowrap text-white">{CONTACT_PHONE.display}</b>.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3">
          {DIRECT.map((d) => (
            <a
              key={d.id}
              href={d.href}
              target={d.id === "whatsapp" ? "_blank" : undefined}
              rel={d.id === "whatsapp" ? "noreferrer" : undefined}
              className={`flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:bg-white/[0.1] ${d.hover}`}
            >
              <ChannelLogo id={d.id} className="h-9 w-9" />
              <span className="text-sm font-medium text-white">{d.label}</span>
              <span className="ml-auto truncate font-mono text-[11px] tracking-tight text-white/90 sm:text-xs sm:tracking-normal">{d.value}</span>
            </a>
          ))}
        </div>
      </motion.aside>

      {/* form */}
      <motion.form
        noValidate
        onSubmit={onSubmit}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.1 }}
        className="relative overflow-hidden rounded-3xl border border-white/20 bg-[#0b1017]/90 p-7 md:p-8"
        aria-label="Contact form"
      >
        <div className="mb-5 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.35em] text-[var(--gold)]">
            Send a message
          </span>
          <span className="hidden font-mono text-[11px] tracking-[0.2em] text-white/95 sm:inline">
            {activeMedium.badge}
          </span>
        </div>

        <fieldset className="mb-5" disabled={status === "sending"}>
          <legend className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.25em] text-white/80">
            Choose platform
          </legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {MEDIUMS.map((m) => (
                <label key={m.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="medium"
                    value={m.id}
                    checked={medium === m.id}
                    onChange={() => selectMedium(m.id)}
                    className="peer sr-only"
                  />
                  <span
                    className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-1.5 sm:gap-2 sm:px-3 py-2.5 text-xs font-medium text-white/80 transition-all hover:border-white/30 hover:bg-white/[0.08] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--gold)] ${m.activeCls}`}
                  >
                    <ChannelLogo id={m.id} />
                    <span>{m.label}</span>
                  </span>
                </label>
            ))}
          </div>
        </fieldset>

        {/* honeypot: off-screen, skipped by keyboard and screen readers */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="c-company">Company</label>
          <input
            id="c-company"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        {medium === "call" ? (
          <div className="flex flex-col items-center gap-5 rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-9 text-center">
            <ChannelLogo id="call" className="h-14 w-14" />
            <p className="whitespace-nowrap font-headline text-xl font-bold text-white sm:text-3xl">{CONTACT_PHONE.display}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <a href={`tel:${CONTACT_PHONE.e164}`} className={primaryCls}>
                {activeMedium.submitLabel}
                <Phone className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => copy(CONTACT_PHONE.display)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-white/20"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy number"}
              </button>
            </div>
            <p className="text-balance text-xs leading-snug text-white/95">{activeMedium.helper}</p>
          </div>
        ) : (
        <>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="c-first" label="First name" error={errors.first}>
            <input
              id="c-first"
              className={inputCls}
              placeholder=" "
              autoComplete="given-name"
              aria-invalid={!!errors.first}
              aria-describedby={errors.first ? "c-first-err" : undefined}
              value={f.first}
              onChange={(e) => set("first", e.target.value)}
            />
          </Field>
          <Field id="c-last" label="Last name" error={errors.last}>
            <input
              id="c-last"
              className={inputCls}
              placeholder=" "
              autoComplete="family-name"
              aria-invalid={!!errors.last}
              aria-describedby={errors.last ? "c-last-err" : undefined}
              value={f.last}
              onChange={(e) => set("last", e.target.value)}
            />
          </Field>
          {needsReach && (
          <div className="sm:col-span-2">
            <Field id="c-reach" label="Your email or phone" error={errors.reach}>
              <input
                id="c-reach"
                className={inputCls}
                placeholder=" "
                autoComplete="email"
              aria-invalid={!!errors.reach}
              aria-describedby={errors.reach ? "c-reach-err" : undefined}
                value={f.reach}
                onChange={(e) => set("reach", e.target.value)}
              />
            </Field>
          </div>
          )}
          <div className="sm:col-span-2">
            <Field id="c-msg" label="Type your message here" error={errors.message}>
              <textarea
                id="c-msg"
                rows={5}
                maxLength={MAX_MESSAGE}
                className={`${inputCls} resize-none`}
                placeholder=" "
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? "c-msg-err" : undefined}
                value={f.message}
                onChange={(e) => set("message", e.target.value)}
              />
            </Field>
            <div className="mt-1 text-right font-mono text-[11px] tracking-wider text-white/95">
              {f.message.length}/{MAX_MESSAGE}
            </div>
          </div>
        </div>

        {needsReach && (
          <>
        <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-white/90">
          <input
            id="c-ok"
            type="checkbox"
            aria-invalid={!!errors.ok}
            aria-describedby={errors.ok ? "c-ok-err" : undefined}
            checked={f.ok}
            onChange={(e) => set("ok", e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--gold)]"
          />
          I give permission to be contacted back using the details above.
        </label>
        {errors.ok && <p id="c-ok-err" className="mt-1.5 text-xs text-rose-300">{errors.ok}</p>}
          </>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={status === "sending" || status === "sent"}
            className={primaryCls}
          >
            {status === "sending"
              ? "Sending…"
              : status === "sent"
                ? medium === "email"
                  ? "Sent"
                  : "Opened"
                : activeMedium.submitLabel}
            {status === "sending" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : status === "sent" ? (
              <Check className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            )}
          </button>
          <p className="max-w-xs text-xs leading-snug text-white/95">
            {activeMedium.helper}
          </p>
        </div>
        </>
        )}

        <p className="sr-only" aria-live="polite">
          {status === "sending" ? "Sending your message…" : ""}
        </p>

        <AnimatePresence mode="wait">
          {status === "sent" && (
            <motion.div
              key="sent"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
              role="status"
              aria-live="polite"
            >
              <div className="mt-6 rounded-2xl border border-emerald-400/50 bg-emerald-400/[0.08] p-5">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-emerald-300">
                  <Check className="h-4 w-4" />
                  {medium === "email"
                    ? "Message sent"
                    : medium === "whatsapp"
                      ? "WhatsApp opened"
                      : "Messages app opened"}
                </div>
                {medium === "email" ? (
                  <p className="mt-3 text-sm leading-relaxed text-white/90">
                    Thanks, {f.first.trim()}! Your message is in my inbox, and I will reply to{" "}
                    <b className="text-white">{f.reach.trim()}</b> soon.
                  </p>
                ) : (
                  <>
                    <p className="mt-3 text-sm leading-relaxed text-white/90">
                      Your message is pre-filled and ready to send via{" "}
                      <b className="text-white">{medium === "whatsapp" ? "WhatsApp" : "SMS"}</b>.
                      Didn&apos;t open? Use the button below or copy your text:
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      <a
                        href={medium === "whatsapp" ? waHref(composed) : smsHref(composed)}
                        target={medium === "whatsapp" ? "_blank" : undefined}
                        rel={medium === "whatsapp" ? "noreferrer" : undefined}
                        className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-400/15 px-4 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-400/25"
                      >
                        <ChannelLogo id={medium} className="h-5 w-5" /> {medium === "whatsapp" ? "Open WhatsApp" : "Open Messages"}
                      </a>
                      <button
                        type="button"
                        onClick={() => copy(composed)}
                        className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? "Copied" : "Copy text"}
                      </button>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={reset}
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                >
                  Send another message
                </button>
              </div>
            </motion.div>
          )}

          {status === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
              role="alert"
            >
              <div className="mt-6 rounded-2xl border border-rose-300/50 bg-rose-400/[0.08] p-5">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-rose-200">
                  <AlertTriangle className="h-4 w-4" /> Not sent
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/90">{serverError}</p>
                <p className="mt-3 text-xs leading-relaxed text-white/95">
                  You can send the same message yourself with one of these:
                </p>
                <p className="mt-3 rounded-xl bg-black/30 p-3 text-sm leading-relaxed text-white/90">
                  {composed}
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <a
                    href={smsHref(composed)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <ChannelLogo id="sms" className="h-5 w-5" /> SMS
                  </a>
                  <a
                    href={waHref(composed)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-400/10 px-4 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-400/20"
                  >
                    <ChannelLogo id="whatsapp" className="h-5 w-5" /> WhatsApp
                  </a>
                  <a
                    href={`mailto:${EMAIL}?subject=${encodeURIComponent("Portfolio enquiry")}&body=${encodeURIComponent(composed)}`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <ChannelLogo id="email" className="h-5 w-5" /> Email app
                  </a>
                  <button
                    type="button"
                    onClick={() => copy(composed)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy text"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.form>
    </div>
  );
};
