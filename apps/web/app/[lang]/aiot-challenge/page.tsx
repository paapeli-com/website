"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, ChevronRight, Cpu, Gift, LogIn, Radio, Send, Trophy } from "lucide-react";
import { toast } from "sonner";

import { CountUp } from "@/components/CountUp";
import { GRID, HeroScene } from "@/components/challenge/HeroScene";
import { LandingFooter } from "@/components/LandingFooter";
import { LandingNavbar } from "@/components/LandingNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/contexts/LanguageContext";
import { CHALLENGE_COPY, type ChallengeCopy } from "@/lib/aiot-challenge";
import { challengePhase, PANEL_CHALLENGE_URL, useNow } from "@/lib/challenge-dates";
import { submitForm } from "@/lib/submitForm";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* /aiot-challenge: the AIoT "From sensor to dashboard" campaign.      */
/*                                                                    */
/* Built on the campaign's own artwork (the LinkedIn posts and the    */
/* site banners): deep navy, the ESP32 board photograph, an orange    */
/* ticket for the 80% AIoT reward and a teal one for the 50% AI       */
/* Inference reward. Copy lives in lib/aiot-challenge.ts.             */
/*                                                                    */
/* The challenge runs 5 to 11 Dey 1405 (lib/challenge-dates.ts) and    */
/* the page follows the date: before it, the form takes reminders and */
/* the path buttons open the setup guide; during it, every button     */
/* goes to the panel; after it, the page says it has ended.           */
/*                                                                    */
/* Both forms (reminder, dashboard contest entry) go to Web3Forms     */
/* through the site's relay, like the contact form. They move to the  */
/* campaign service once that has its intake API.                     */
/* ------------------------------------------------------------------ */

const ACCESS_KEY = "131ad66a-900d-4406-ae8b-9d13562a36cc";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STEP_ICONS = [LogIn, Cpu, ChartNoAxesCombined];

type RewardKey = "aiot" | "inference";

const NAVY = "bg-[#0a1424]";

export default function AiotChallengePage() {
  const { language, isRTL } = useLanguage();
  const copy = CHALLENGE_COPY[language] ?? CHALLENGE_COPY.en;
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const now = useNow();
  /* Until the browser has read the date, render the pre-launch page: it is
     what the built HTML holds, so nothing jumps on a first visit before 5 Dey. */
  const phase = now === null ? "before" : challengePhase(now);
  const docs = language === "en" ? "https://docs.paapeli.com/docs" : `https://docs.paapeli.com/${language}/docs`;
  const guide = {
    real: `${docs}/Tutorials/connect-first-device`,
    virtual: `${docs}/Tutorials/connect-first-device#virtual-device`,
  };

  const [form, setForm] = useState({ name: "", email: "", device: "esp32", goal: "" });
  const [entry, setEntry] = useState({ email: "", link: "" });
  const [sending, setSending] = useState(false);
  const [details, setDetails] = useState<RewardKey | null>(null);
  const [path, setPath] = useState<"real" | "virtual">("real");

  /* Before 5 Dey a path's button opens its setup guide, so the reader can
     have a device sending before the week starts; during the week it opens
     the panel; afterwards it goes to the closing note. */
  const start = (next: "real" | "virtual") => {
    setPath(next);
    setForm((f) => ({ ...f, device: next === "virtual" ? "no-board" : f.device === "no-board" ? "esp32" : f.device }));
    if (phase === "before") window.open(guide[next], "_blank", "noopener,noreferrer");
    else if (phase === "live") window.location.href = PANEL_CHALLENGE_URL;
    else scrollTo("remind");
  };

  const primary = () => (phase === "live" ? (window.location.href = PANEL_CHALLENGE_URL) : scrollTo("remind"));

  const utm = () => {
    // UTM tags tell which post or channel brought the reader.
    const params = new URLSearchParams(window.location.search);
    return ["utm_source", "utm_medium", "utm_campaign", "utm_content"]
      .map((k) => (params.get(k) ? `${k}=${params.get(k)}` : ""))
      .filter(Boolean)
      .join(", ");
  };

  /* The address takes the section's #id too, so it can be copied and shared:
     /aiot-challenge#contest opens straight on the dashboard contest. */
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
    const device = copy.form.deviceOptions.find((o) => o.value === form.device);
    const payload = {
      access_key: ACCESS_KEY,
      from_name: "Paapeli Website",
      subject: "AIoT challenge: start reminder",
      "Full Name": form.name.trim(),
      Email: form.email.trim(),
      Device: `${device?.label ?? form.device} (${form.device})`,
      Goal: form.goal.trim(),
      Language: language,
      UTM: utm(),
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

  /* A contest entry: the account email and the dashboard's share link. The
     team checks the 60 points and opens the link when judging. */
  const onEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(entry.email.trim())) {
      toast.error(copy.form.invalidEmail);
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(entry.link.trim())) {
      toast.error(copy.contest.invalidLink);
      return;
    }
    setSending(true);
    const sent = await submitForm(
      JSON.stringify({
        access_key: ACCESS_KEY,
        from_name: "Paapeli Website",
        subject: "AIoT challenge: dashboard contest entry",
        Email: entry.email.trim(),
        "Dashboard link": entry.link.trim(),
        Language: language,
        UTM: utm(),
        "Source Page": "aiot-challenge#contest",
      }),
      { "Content-Type": "application/json", Accept: "application/json" },
    );
    setSending(false);
    if (!sent) {
      toast.error(copy.form.failure);
      return;
    }
    toast.success(copy.contest.success);
    setEntry({ email: "", link: "" });
  };

  return (
    <div className="min-h-screen bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <LandingNavbar overlay />

      <main>
        {/* -------------------------------- Hero ------------------------------- */}
        <section className={cn("relative isolate overflow-hidden pt-16 text-white", NAVY)}>
          {/* The grid the demo's readings travel on, so it fades nowhere. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 [background-image:linear-gradient(rgba(255,255,255,0.075)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.075)_1px,transparent_1px)]"
            style={{ backgroundSize: `${GRID}px ${GRID}px` }}
          />
          {/* Not positioned: the scene draws its route against the whole section. */}
          <div className="container mx-auto grid items-center gap-12 px-4 py-14 md:py-20 xl:grid-cols-[0.85fr_1.15fr] xl:gap-16">
            <div className="max-w-2xl">
              <span className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <Trophy className="h-4 w-4" />
                {copy.hero.eyebrow}
              </span>
              <p className="mb-5 flex items-center gap-2 text-sm font-medium text-white/85">
                <CalendarDays className="h-4 w-4 text-primary" />
                {copy.hero.dates}
              </p>
              <h1 className="mb-5 text-4xl font-bold leading-tight md:text-5xl rtl:text-3xl rtl:leading-snug rtl:md:text-5xl rtl:md:leading-snug">
                {copy.hero.title}
              </h1>
              <p className="mb-8 max-w-xl text-base text-white/75 md:text-lg">{copy.hero.description}</p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className="h-12 px-7 text-base font-semibold" onClick={primary} disabled={phase === "ended"}>
                  {copy.hero.primary[phase]}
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

            <HeroScene copy={copy.demo} language={language} />
          </div>
        </section>

        <SectionNav copy={copy.nav} onPick={scrollTo} />

        {/* ------------------------------ Rewards ------------------------------ */}
        <section id="rewards" className="scroll-mt-28 bg-background py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-3 text-center text-3xl font-bold text-foreground rtl:text-2xl md:text-4xl rtl:md:text-3xl">
              {copy.rewards.heading}
            </h2>
            <p className="mb-10 text-center text-muted-foreground">{copy.rewards.subheading}</p>

            {/* Both tickets are the same size and say what the reader gains. The
                details open across the full width under them, or right under
                their own ticket on a phone, so neither ticket grows hollow. */}
            <div className="grid gap-6 lg:grid-cols-2">
              <RewardTicket tone="orange" reward={copy.rewards.aiot} copy={copy.rewards} open={details === "aiot"} onToggle={() => setDetails(details === "aiot" ? null : "aiot")} className="order-1" />
              <RewardTicket tone="teal" reward={copy.rewards.inference} copy={copy.rewards} open={details === "inference"} onToggle={() => setDetails(details === "inference" ? null : "inference")} className="order-3" />
              {details && (
                <RewardDetails
                  key={details}
                  tone={details === "aiot" ? "orange" : "teal"}
                  reward={copy.rewards[details]}
                  className={cn("lg:order-5 lg:col-span-2", details === "aiot" ? "order-2" : "order-4")}
                />
              )}
            </div>
          </div>
        </section>

        {/* ----------------------------- Contest ------------------------------ */}
        <section id="contest" className={cn("scroll-mt-28 py-16 text-white md:py-20", NAVY)}>
          <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d4a64a]/60 bg-[#3a311c] px-3 py-1 text-sm font-semibold text-[#f2cf7a]">
                <Trophy className="h-4 w-4" />
                {copy.contest.eyebrow}
              </span>
              <h2 className="mb-4 text-3xl font-bold rtl:text-2xl md:text-4xl rtl:md:text-3xl">{copy.contest.heading}</h2>
              <p className="max-w-lg text-white/75">{copy.contest.text}</p>
              <ul className="mt-6 space-y-2">
                {copy.contest.rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2 text-sm text-white/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#f2cf7a]" />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            {phase === "live" ? (
              <form onSubmit={onEnter} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <Field label={copy.contest.email} htmlFor="e-email">
                  <Input id="e-email" type="email" required dir="ltr" value={entry.email} onChange={(e) => setEntry({ ...entry, email: e.target.value })} className="h-11 border-white/15 bg-white/5 text-white" />
                </Field>
                <Field label={copy.contest.link} htmlFor="e-link">
                  <Input id="e-link" type="url" required dir="ltr" placeholder={copy.contest.linkPlaceholder} value={entry.link} onChange={(e) => setEntry({ ...entry, link: e.target.value })} className="h-11 border-white/15 bg-white/5 text-white placeholder:text-white/40" />
                </Field>
                <p className="text-xs text-white/60">{copy.contest.linkHint}</p>
                <Button type="submit" size="lg" disabled={sending} className="h-12 w-full text-base font-semibold">
                  <Send className="h-4 w-4" />
                  {sending ? copy.form.sending : copy.contest.submit}
                </Button>
              </form>
            ) : (
              <div className="flex items-center rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white/80">
                <p>{phase === "before" ? copy.contest.opensOn : copy.contest.closed}</p>
              </div>
            )}
          </div>
        </section>

        {/* ------------------------------- Steps ------------------------------- */}
        <section id="steps" className="scroll-mt-28 bg-card py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-12 text-center text-2xl font-bold text-foreground md:text-3xl rtl:text-xl rtl:md:text-2xl">
              {copy.steps.heading}
            </h2>
            <ol className="mx-auto grid max-w-6xl gap-12 md:grid-cols-3 md:gap-14">
              {copy.steps.items.map((step, i) => {
                const Icon = STEP_ICONS[i] ?? Cpu;
                return (
                  <li key={step.title} className="relative flex flex-col items-center border border-border bg-background px-6 pb-7 pt-9 text-center">
                    <span className="absolute start-0 top-0 flex size-10 items-center justify-center bg-primary text-lg font-bold text-white">
                      {(i + 1).toLocaleString(language === "en" ? "en" : language === "fa" ? "fa-IR" : "ar-EG")}
                    </span>
                    <Icon className="size-16 text-primary" strokeWidth={1.4} />
                    <h3 className="mb-2 mt-5 text-lg font-bold text-foreground">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                    {i < copy.steps.items.length - 1 && (
                      /* On to the next step: down on a phone, sideways beside it. */
                      <span aria-hidden className="absolute -bottom-12 left-1/2 flex h-12 -translate-x-1/2 items-center text-primary md:bottom-auto md:left-auto md:top-1/2 md:h-auto md:w-14 md:-translate-y-1/2 md:translate-x-0 md:justify-center md:ltr:-right-14 md:rtl:-left-14">
                        <ChevronRight className="size-8 rotate-90 md:rotate-0 md:rtl:rotate-180" strokeWidth={2.2} />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ------------------------------- Paths ------------------------------- */}
        <section id="paths" className="scroll-mt-28 bg-background py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className="mb-10 text-center text-2xl font-bold text-foreground md:text-3xl rtl:text-xl rtl:md:text-2xl">
              {copy.paths.heading}
            </h2>
            <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2">
              <PathCard icon={Cpu} {...copy.paths.real} start={phase === "before" ? copy.paths.prepare : copy.paths.start} selected={path === "real"} onSelect={() => setPath("real")} onStart={() => start("real")} />
              <PathCard icon={Radio} {...copy.paths.virtual} start={phase === "before" ? copy.paths.prepare : copy.paths.start} selected={path === "virtual"} onSelect={() => setPath("virtual")} onStart={() => start("virtual")} />
            </div>
          </div>
        </section>

        {/* -------------------------------- Form ------------------------------- */}
        <section id="remind" className={cn("scroll-mt-28 py-16 text-white md:py-20", NAVY)}>
          <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 text-3xl font-bold rtl:text-2xl md:text-4xl rtl:md:text-3xl">
                {phase === "before" ? copy.form.heading : copy.form[phase].heading}
              </h2>
              <p className="max-w-lg text-white/75">{phase === "before" ? copy.form.description : copy.form[phase].text}</p>
              {phase === "live" && (
                <Button asChild size="lg" className="mt-6 h-12 px-7 text-base font-semibold">
                  <a href={PANEL_CHALLENGE_URL}>
                    {copy.form.live.button}
                    <Arrow className="h-5 w-5" />
                  </a>
                </Button>
              )}
              <div className="mt-8 flex flex-col gap-3">
                <RewardPill tone="orange" text={copy.hero.badge80} />
                <RewardPill tone="teal" text={copy.hero.badge50} />
              </div>
            </div>

            {phase === "before" && (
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
            )}
          </div>
        </section>

        {/* -------------------------------- FAQ -------------------------------- */}
        <section id="faq" className="scroll-mt-28 bg-background py-16 md:py-20">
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

const SECTIONS = [
  { id: "rewards", key: "rewards" },
  { id: "contest", key: "contest" },
  { id: "steps", key: "steps" },
  { id: "paths", key: "paths" },
  { id: "remind", key: "form" },
  { id: "faq", key: "faq" },
] as const;

/* The strip under the hero. It stays under the site header while the page
   scrolls and marks the section being read. */
function SectionNav({ copy, onPick }: { copy: ChallengeCopy["nav"]; onPick: (id: string) => void }) {
  const [active, setActive] = useState("");

  useEffect(() => {
    // The section that covers the line just below the strip is the one being read.
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setActive(e.target.id);
        else setActive((now) => (now === e.target.id ? "" : now));
      }),
      { rootMargin: "-30% 0px -69% 0px" },
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label={copy.label} className={cn("sticky top-16 z-40 border-y border-white/10 text-white", NAVY)}>
      <div className="container mx-auto flex overflow-x-auto px-4 [scrollbar-width:none] md:justify-center [&::-webkit-scrollbar]:hidden">
        {SECTIONS.map(({ id, key }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={active === id ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              onPick(id);
            }}
            className={cn(
              "flex h-12 shrink-0 items-center whitespace-nowrap border-b-2 px-4 text-sm font-medium transition-colors md:px-7",
              active === id ? "border-primary text-white" : "border-transparent text-white/70 hover:text-white",
            )}
          >
            {copy[key]}
          </a>
        ))}
      </div>
    </nav>
  );
}

const TONES = {
  orange: {
    pill: "border-[#c56a2a]/70 bg-[#3a2a22] text-white",
    value: "text-[#ff9a4d]",
    ticket: "bg-[#3a2a22]",
  },
  teal: {
    pill: "border-[#3f9c92]/70 bg-[#123838] text-white",
    value: "text-[#7fe3cf]",
    ticket: "bg-[#123838]",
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

type Reward = ChallengeCopy["rewards"]["aiot"];

/* A reward is a coupon, so it looks like one: the figure on a stub that tears
   off along the dashed line, with a notch at each end of it. */
function RewardTicket({
  tone, reward, copy, open, onToggle, className,
}: {
  tone: keyof typeof TONES;
  reward: Reward;
  copy: ChallengeCopy["rewards"];
  open: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const t = TONES[tone];
  const notch = "absolute size-7 rounded-full bg-background";
  return (
    <article className={cn("relative flex flex-col overflow-hidden rounded-2xl text-white sm:flex-row", t.ticket, className)}>
      <div className="relative flex flex-col items-center justify-center gap-3 border-b-2 border-dashed border-white/25 px-6 py-8 text-center sm:w-[210px] sm:shrink-0 sm:border-b-0 sm:border-e-2">
        <p className={cn("text-6xl font-extrabold leading-none lg:text-7xl", t.value)}><CountUp value={reward.value} className="proportional-nums" /></p>
        <p className="text-sm font-semibold text-white/85">{reward.stage}</p>
        <span aria-hidden className={cn(notch, "-bottom-[15px] -start-3.5 sm:-end-[15px] sm:-top-3.5 sm:bottom-auto sm:start-auto")} />
        <span aria-hidden className={cn(notch, "-bottom-[15px] -end-3.5 sm:-bottom-3.5 sm:-end-[15px]")} />
      </div>
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <h3 className="text-xl font-bold">{reward.title}</h3>
        <p className="mt-1 text-sm text-white/75">{reward.terms}</p>
        <p className="mt-5 text-sm text-white/75">{reward.worth.label}</p>
        <p className={cn("text-2xl font-extrabold", t.value)}>{reward.worth.amount}</p>
        <p className="mt-1 text-sm leading-relaxed text-white/75">{reward.worth.note}</p>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 pt-5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          {open ? copy.less : copy.more}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
    </article>
  );
}

function RewardDetails({ tone, reward, className }: { tone: keyof typeof TONES; reward: Reward; className?: string }) {
  const t = TONES[tone];
  return (
    <div className={cn("rounded-2xl p-6 text-white duration-300 animate-in fade-in slide-in-from-top-2 md:p-8", t.ticket, className)}>
      <div className={cn("grid gap-8", reward.ai && "lg:grid-cols-2")}>
        <div>
          <p className="mb-2 text-lg font-bold">{reward.whatHeading}</p>
          <p className="max-w-3xl text-sm leading-relaxed text-white/85">{reward.what}</p>
          <ul className="mt-4 space-y-2">
            {reward.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2 text-sm text-white/90">
                <Check className={cn("mt-0.5 h-4 w-4 shrink-0", t.value)} />
                {b}
              </li>
            ))}
          </ul>
        </div>
        {reward.ai && (
          <div>
            <p className="mb-2 text-lg font-bold">{reward.ai.heading}</p>
            <dl className="divide-y divide-white/15">
              {reward.ai.items.map((item) => (
                <div key={item.title} className="py-3">
                  <dt className={cn("text-sm font-bold", t.value)}>{item.title}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-white/80">{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

/* Either card can be chosen, and the chosen one's button lights up. Pressing
   the other card's button chooses that card and goes on in one step. */
function PathCard({
  icon: Icon, title, text, points, start, selected, onSelect, onStart,
}: {
  icon: typeof Cpu;
  title: string;
  text: string;
  points: string;
  start: string;
  selected: boolean;
  onSelect: () => void;
  onStart: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex cursor-pointer flex-col border-2 p-6 transition-colors",
        selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" aria-pressed={selected} onClick={onSelect} className="flex items-center gap-3 text-start">
          <Icon className={cn("size-9 shrink-0", selected ? "text-primary" : "text-muted-foreground")} strokeWidth={1.5} />
          <span className="text-lg font-bold text-foreground">{title}</span>
        </button>
        <span className="shrink-0 text-sm font-bold text-[#b34700] dark:text-primary">{points}</span>
      </div>
      <p className="mb-6 text-sm leading-relaxed text-muted-foreground">{text}</p>
      <Button
        type="button"
        variant={selected ? "default" : "outline"}
        onClick={(e) => {
          e.stopPropagation();
          onStart();
        }}
        className="mt-auto h-11 w-full px-6 font-semibold sm:w-fit"
      >
        {start}
        <ArrowRight className="h-4 w-4 rtl:rotate-180" />
      </Button>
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
