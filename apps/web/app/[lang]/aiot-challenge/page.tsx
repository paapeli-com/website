"use client";

import { useState } from "react";
import Image from "next/image";
import { Activity, ArrowLeft, ArrowRight, BellRing, Check, Cpu, Gift, LogIn, Radio, Send, Trophy } from "lucide-react";
import { toast } from "sonner";

import { CountUp } from "@/components/CountUp";
import { LandingFooter } from "@/components/LandingFooter";
import { LandingNavbar } from "@/components/LandingNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/contexts/LanguageContext";
import { CHALLENGE_COPY } from "@/lib/aiot-challenge";
import { submitForm } from "@/lib/submitForm";
import { cn } from "@/lib/utils";

import board from "@/src/assets/aiot-challenge-board.jpg";

/* ------------------------------------------------------------------ */
/* /aiot-challenge: the AIoT "From sensor to dashboard" campaign.      */
/*                                                                    */
/* Built on the campaign's own artwork (the LinkedIn posts and the    */
/* site banners): deep navy, the ESP32 board photograph, an orange    */
/* card for the 80% AIoT reward and a teal one for the 50% AI         */
/* Inference reward. Copy lives in lib/aiot-challenge.ts.             */
/*                                                                    */
/* The request form goes to Web3Forms through the site's relay, like  */
/* the contact form. It moves to the campaign service once that has   */
/* its intake API.                                                    */
/* ------------------------------------------------------------------ */

const ACCESS_KEY = "131ad66a-900d-4406-ae8b-9d13562a36cc";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STEP_ICONS = [LogIn, Cpu, Activity];

const NAVY = "bg-[#0a1424]";

export default function AiotChallengePage() {
  const { language, isRTL } = useLanguage();
  const copy = CHALLENGE_COPY[language] ?? CHALLENGE_COPY.en;
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const [form, setForm] = useState({ name: "", email: "", device: "esp32", goal: "" });
  const [sending, setSending] = useState(false);

  /* The address takes the section's #id too, so it can be copied and shared:
     /aiot-challenge#early-access opens straight on the request form. */
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#${id}`);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(form.email.trim())) {
      toast.error(copy.form.invalidEmail);
      return;
    }
    setSending(true);
    // UTM tags tell which post or channel brought the applicant.
    const params = new URLSearchParams(window.location.search);
    const utm = ["utm_source", "utm_medium", "utm_campaign", "utm_content"]
      .map((k) => (params.get(k) ? `${k}=${params.get(k)}` : ""))
      .filter(Boolean)
      .join(", ");
    const device = copy.form.deviceOptions.find((o) => o.value === form.device);
    const payload = {
      access_key: ACCESS_KEY,
      from_name: "Paapeli Website",
      subject: "AIoT challenge: early access request",
      "Full Name": form.name.trim(),
      Email: form.email.trim(),
      Device: `${device?.label ?? form.device} (${form.device})`,
      Goal: form.goal.trim(),
      Language: language,
      UTM: utm,
      "Source Page": "aiot-challenge",
    };
    const sent = await submitForm(JSON.stringify(payload), {
      "Content-Type": "application/json",
      Accept: "application/json",
    });
    setSending(false);
    if (!sent) {
      toast.error(copy.form.failure);
      return;
    }
    toast.success(copy.form.success);
    setForm({ name: "", email: "", device: "esp32", goal: "" });
  };

  return (
    <div className="min-h-screen bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <LandingNavbar overlay />

      <main>
        {/* -------------------------------- Hero ------------------------------- */}
        <section className={cn("relative isolate overflow-hidden pt-16 text-white", NAVY)}>
          {/* Faint grid, as on the campaign posts. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]"
          />
          <div className="container relative mx-auto grid items-center gap-10 px-4 py-16 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/50 bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
                <Trophy className="h-4 w-4" />
                {copy.hero.eyebrow}
              </span>
              <h1 className="mb-5 text-4xl font-bold leading-tight md:text-5xl rtl:text-3xl rtl:leading-snug rtl:md:text-5xl">
                {copy.hero.title}
              </h1>
              <p className="mb-7 max-w-xl text-base text-white/75 md:text-lg">{copy.hero.description}</p>

              <div className="mb-8 flex flex-col gap-3 sm:flex-row">
                <RewardPill tone="orange" text={copy.hero.badge80} />
                <RewardPill tone="teal" text={copy.hero.badge50} />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className="h-12 px-7 text-base font-semibold" onClick={() => scrollTo("early-access")}>
                  {copy.hero.primary}
                  <Arrow className="h-5 w-5" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-white/40 bg-white/5 px-7 text-base text-white hover:bg-white/15 hover:text-white"
                  onClick={() => scrollTo("rewards")}
                >
                  {copy.hero.secondary}
                </Button>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-2xl">
                <Image src={board} alt="ESP32" priority sizes="(max-width: 1024px) 100vw, 520px" className="h-auto w-full object-cover" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0a1424]/70 via-transparent to-transparent" />
              </div>
              <HeroChart language={language} />
            </div>
          </div>
          <div className="h-10" />
        </section>

        {/* ------------------------------ Rewards ------------------------------ */}
        <section id="rewards" className="scroll-mt-16 bg-background py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-3 text-center text-3xl font-bold text-foreground rtl:text-2xl md:text-4xl rtl:md:text-3xl">
              {copy.rewards.heading}
            </h2>
            <p className="mb-10 text-center text-muted-foreground">{copy.rewards.subheading}</p>

            <div className="grid items-start gap-6 lg:grid-cols-2">
              <RewardCard tone="orange" icon={Gift} reward={copy.rewards.aiot} />
              <RewardCard tone="teal" icon={Gift} reward={copy.rewards.inference} />
            </div>
          </div>
        </section>

        {/* ------------------------------- Steps ------------------------------- */}
        <section className="bg-muted/30 py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-10 text-center text-2xl font-bold text-foreground md:text-3xl rtl:text-xl rtl:md:text-2xl">
              {copy.steps.heading}
            </h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {copy.steps.items.map((step, i) => {
                const Icon = STEP_ICONS[i] ?? BellRing;
                return (
                  <li key={step.title} className="relative rounded-2xl border border-border bg-background p-5">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-sm font-semibold text-primary">{(i + 1).toLocaleString(language === "en" ? "en" : language === "fa" ? "fa-IR" : "ar-EG")}</span>
                    </div>
                    <h3 className="mb-1.5 text-base font-bold text-foreground">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ------------------------------- Paths ------------------------------- */}
        <section className="bg-background py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-10 text-center text-2xl font-bold text-foreground md:text-3xl rtl:text-xl rtl:md:text-2xl">
              {copy.paths.heading}
            </h2>
            <div className="grid gap-5 md:grid-cols-2">
              <PathCard icon={Cpu} title={copy.paths.real.title} text={copy.paths.real.text} points={copy.paths.real.points} strong />
              <PathCard icon={Radio} title={copy.paths.virtual.title} text={copy.paths.virtual.text} points={copy.paths.virtual.points} />
            </div>
          </div>
        </section>

        {/* -------------------------------- Form ------------------------------- */}
        <section id="early-access" className={cn("scroll-mt-16 py-16 text-white md:py-20", NAVY)}>
          <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 text-3xl font-bold rtl:text-2xl md:text-4xl rtl:md:text-3xl">{copy.form.heading}</h2>
              <p className="max-w-lg text-white/75">{copy.form.description}</p>
              <div className="mt-8 flex flex-col gap-3">
                <RewardPill tone="orange" text={copy.hero.badge80} />
                <RewardPill tone="teal" text={copy.hero.badge50} />
              </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <Field label={copy.form.name} htmlFor="c-name">
                <Input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 border-white/15 bg-white/5 text-white" />
              </Field>
              <Field label={copy.form.email} htmlFor="c-email">
                <Input id="c-email" type="email" required dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11 border-white/15 bg-white/5 text-white" />
              </Field>
              <Field label={copy.form.device}>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {copy.form.deviceOptions.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setForm({ ...form, device: o.value })}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-md border px-2 text-sm transition-colors",
                        form.device === o.value ? "border-primary bg-primary/15 text-white" : "border-white/15 text-white/75 hover:border-white/40",
                      )}
                    >
                      {form.device === o.value && <Check className="h-4 w-4 text-primary" />}
                      {o.label}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={copy.form.goal} htmlFor="c-goal">
                <Textarea
                  id="c-goal"
                  rows={3}
                  maxLength={500}
                  placeholder={copy.form.goalPlaceholder}
                  value={form.goal}
                  onChange={(e) => setForm({ ...form, goal: e.target.value })}
                  className="border-white/15 bg-white/5 text-white placeholder:text-white/40"
                />
              </Field>
              <Button type="submit" size="lg" disabled={sending} className="h-12 w-full text-base font-semibold">
                <Send className="h-4 w-4" />
                {sending ? copy.form.sending : copy.form.submit}
              </Button>
            </form>
          </div>
        </section>

        {/* -------------------------------- FAQ -------------------------------- */}
        <section className="bg-background py-16 md:py-20">
          <div className="container mx-auto max-w-3xl px-4">
            <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl rtl:text-xl rtl:md:text-2xl">
              {copy.faq.heading}
            </h2>
            <div className="divide-y divide-border rounded-2xl border border-border">
              {copy.faq.items.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground">
                    {item.q}
                    <span className="text-primary transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

const CHART_COPY = {
  en: { title: "Motor temperature", measured: "Measured", forecast: "AI forecast", limit: "Alarm limit", alert: "Alarm before failure", now: "Now" },
  fa: { title: "دمای موتور", measured: "اندازه‌گیری‌شده", forecast: "پیش‌بینی هوش مصنوعی", limit: "حد هشدار", alert: "هشدار پیش از خرابی", now: "اکنون" },
  ar: { title: "حرارة المحرك", measured: "القياس", forecast: "توقع الذكاء الاصطناعي", limit: "حد الإنذار", alert: "إنذار قبل العطل", now: "الآن" },
} as const;

/* What the panel does with a reading: measure, forecast, warn. An
   illustration, so it carries no figures that could pass for a real device's. */
function HeroChart({ language }: { language: keyof typeof CHART_COPY }) {
  const c = CHART_COPY[language] ?? CHART_COPY.en;
  return (
    <div className="absolute -bottom-6 start-4 end-4 rounded-2xl border border-white/15 bg-[#13213a]/95 p-4 shadow-xl backdrop-blur md:start-8 md:end-8">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{c.title}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-300">
          <BellRing className="h-3.5 w-3.5" />
          {c.alert}
        </span>
      </div>
      <svg viewBox="0 0 400 110" className="h-auto w-full" aria-hidden>
        <defs>
          <linearGradient id="heroFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="hsl(28 100% 50%)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(28 100% 50%)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 50, 80].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#fff" strokeOpacity="0.07" />
        ))}
        <line x1="0" x2="400" y1="32" y2="32" stroke="#f87171" strokeWidth="1.5" strokeDasharray="5 4" />
        <line x1="250" x2="250" y1="6" y2="106" stroke="#fff" strokeOpacity="0.25" />
        <path d="M0 88 C25 84 40 92 65 86 S105 78 125 82 S165 70 185 73 S225 62 250 58 L250 106 L0 106 Z" fill="url(#heroFill)" />
        <path d="M0 88 C25 84 40 92 65 86 S105 78 125 82 S165 70 185 73 S225 62 250 58" fill="none" stroke="hsl(28 100% 55%)" strokeWidth="2.5" />
        <path d="M250 58 C285 52 315 40 335 32 S375 16 396 12" fill="none" stroke="#7fe3cf" strokeWidth="2.5" strokeDasharray="6 5" />
        <circle cx="250" cy="58" r="4" fill="hsl(28 100% 55%)" />
        <circle cx="335" cy="32" r="9" fill="#f87171" fillOpacity="0.25" />
        <circle cx="335" cy="32" r="4" fill="#f87171" />
        <text x="256" y="102" fill="#fff" fillOpacity="0.6" fontSize="11" textAnchor={language === "en" ? "start" : "end"} direction={language === "en" ? "ltr" : "rtl"}>
          {c.now}
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
        <Legend className="bg-[hsl(28_100%_55%)]" text={c.measured} />
        <Legend className="bg-[#7fe3cf]" text={c.forecast} />
        <Legend className="bg-red-400" text={c.limit} />
      </div>
    </div>
  );
}

function Legend({ className, text }: { className: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-1 w-4 rounded-full", className)} />
      {text}
    </span>
  );
}

const TONES = {
  orange: {
    pill: "border-[#c56a2a]/70 bg-[#3a2a22] text-white",
    value: "text-[#ff9a4d]",
    card: "border-[#c56a2a]/60 bg-[#3a2a22] text-white",
    chip: "bg-[#ff9a4d]/15 text-[#ffb27a]",
  },
  teal: {
    pill: "border-[#3f9c92]/70 bg-[#123838] text-white",
    value: "text-[#7fe3cf]",
    card: "border-[#3f9c92]/60 bg-[#123838] text-white",
    chip: "bg-[#7fe3cf]/15 text-[#9ff0df]",
  },
} as const;

function RewardPill({ tone, text }: { tone: keyof typeof TONES; text: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold", TONES[tone].pill)}>
      <Gift className={cn("h-4 w-4", TONES[tone].value)} />
      {text}
    </span>
  );
}

function RewardCard({
  tone,
  icon: Icon,
  reward,
}: {
  tone: keyof typeof TONES;
  icon: typeof Gift;
  reward: (typeof CHALLENGE_COPY)["en"]["rewards"]["aiot"];
}) {
  const t = TONES[tone];
  return (
    <article className={cn("flex flex-col rounded-3xl border p-6 md:p-8", t.card)}>
      <span className={cn("mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", t.chip)}>
        <Icon className="h-3.5 w-3.5" />
        {reward.stage}
      </span>
      <p className={cn("text-6xl font-extrabold leading-none md:text-7xl", t.value)}><CountUp value={reward.value} /></p>
      <h3 className="mt-3 text-xl font-bold md:text-2xl">{reward.title}</h3>
      <p className="mt-1 text-sm text-white/70">{reward.terms}</p>

      {reward.worth && (
        <div className={cn("mt-5 rounded-2xl border p-4", t.pill)}>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm text-white/80">{reward.worth.label}</span>
            <span className={cn("text-2xl font-extrabold", t.value)}>{reward.worth.amount}</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/70">{reward.worth.note}</p>
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-black/20 p-4">
        <p className="mb-1.5 text-sm font-bold">{reward.whatHeading}</p>
        <p className="text-sm leading-relaxed text-white/80">{reward.what}</p>
        <ul className="mt-3 space-y-1.5">
          {reward.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-white/85">
              <Check className={cn("mt-0.5 h-4 w-4 shrink-0", t.value)} />
              {b}
            </li>
          ))}
        </ul>
      </div>

      {reward.ai && (
        <div className="mt-4 rounded-2xl bg-black/20 p-4">
          <p className="mb-3 text-sm font-bold">{reward.ai.heading}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {reward.ai.items.map((item) => (
              <div key={item.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <p className={cn("text-sm font-bold", t.value)}>{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/75">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function PathCard({ icon: Icon, title, text, points, strong }: { icon: typeof Cpu; title: string; text: string; points: string; strong?: boolean }) {
  return (
    <div className={cn("rounded-2xl border p-6", strong ? "border-primary/50 bg-primary/5" : "border-border bg-card")}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </span>
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
        </span>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{points}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm text-white/85">
        {label}
      </Label>
      {children}
    </div>
  );
}
