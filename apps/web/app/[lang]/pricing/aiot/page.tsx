"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, CircleCheck, Minus, Server, ShieldCheck, Wrench, type LucideIcon } from "lucide-react";

import { CountUp } from "@/components/CountUp";
import { CtaSection } from "@/components/CtaSection";
import { LandingFooter } from "@/components/LandingFooter";
import { LandingNavbar } from "@/components/LandingNavbar";
import { PricingFaq } from "@/components/PricingFaq";
import { useLanguage } from "@/contexts/LanguageContext";
import { contactHref } from "@/lib/contact-link";
import { PANEL_URL } from "@/lib/panel";
import { PRICING_COPY, type PanelIcon, type Plan, type PricingCopy, type PricingTabKey, type TabPanel } from "@/lib/pricing";
import { localePath } from "@/lib/seo";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* AIoT pricing: two tabs (cloud plans, on-premise), four plan cards    */
/* that name a price and two capacities, and one table that compares    */
/* everything else. Copy and figures live in lib/pricing.ts.            */
/*                                                                    */
/* /pricing/aiot#on-premise opens on the second tab.                    */
/* ------------------------------------------------------------------ */

const TABS: PricingTabKey[] = ["subscription", "onpremise"];
const ON_PREMISE_HASH = "#on-premise";

const HEADING = "text-2xl font-bold text-[#101828] dark:text-foreground sm:text-3xl rtl:text-xl rtl:sm:text-2xl";

const PlanCard = ({ plan, language }: { plan: Plan; language: string }) => {
  const popular = !!plan.badge;
  const toPanel = plan.cta.action === "panel";

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border bg-white p-5 dark:bg-card",
        popular ? "border-primary bg-[#fffaf5] shadow-[0_8px_24px_-12px_rgba(255,121,0,0.35)] dark:bg-primary/5" : "border-[#e5e7eb] dark:border-border",
      )}
    >
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h3 className="text-xl font-semibold text-[#101828] dark:text-foreground">{plan.name}</h3>
        {plan.badge && (
          <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-[#b34700] dark:text-primary">{plan.badge}</span>
        )}
      </div>

      <p className="mt-3 flex min-h-10 flex-wrap items-baseline gap-x-1.5 whitespace-nowrap text-3xl font-bold text-[#101828] dark:text-foreground rtl:text-2xl">
        {/* A word ("Custom") is not a figure, so it does not count up. */}
        {/\d/.test(plan.price) ? <CountUp value={plan.price} className="proportional-nums" /> : plan.price}
        {plan.currency && <span>{plan.currency}</span>}
      </p>
      <p className="mt-1 min-h-5 text-xs text-[#6a7282] dark:text-muted-foreground">{plan.period}</p>
      <p className="mt-2 text-sm text-[#4a5565] dark:text-muted-foreground xl:min-h-11">{plan.description}</p>

      {/* The panel lives on another origin, so it is a plain <a>. */}
      <a
        href={plan.checkout ? `${PANEL_URL}/CloudManagement/checkout?plan=${plan.checkout}` : toPanel ? PANEL_URL : contactHref(language, "pricing")}
        target={toPanel ? "_blank" : undefined}
        rel={toPanel ? "noopener noreferrer" : undefined}
        className={cn(
          "mt-4 flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors",
          plan.cta.primary
            ? "bg-[#ff7900] text-white hover:bg-[#e66d00]"
            : "border border-[#d1d5dc] text-[#101828] hover:bg-[#f9fafb] dark:border-border dark:text-foreground dark:hover:bg-muted",
        )}
      >
        {plan.cta.label}
      </a>

      <ul className="mt-5 grid grid-cols-1 gap-2.5 border-t border-[#e5e7eb] pt-4 dark:border-border min-[400px]:grid-cols-2 sm:grid-cols-1">
        {plan.highlights.map((line) => (
          <li key={line} className="flex items-center gap-2 text-sm text-[#4a5565] dark:text-muted-foreground">
            <Check className="size-4 shrink-0 text-[#d56300]" />
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
};

/* On a phone the table scrolls sideways while the feature names stay put. */
const CompareTable = ({ copy }: { copy: PricingCopy }) => {
  const { compare, plans } = copy;
  return (
    <div className="w-full">
      <h2 className={HEADING}>{compare.heading}</h2>
      <p className="mt-2 text-sm text-[#4a5565] dark:text-muted-foreground md:hidden">{compare.hint}</p>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-[#e5e7eb] dark:border-border" tabIndex={0} role="region" aria-label={compare.heading}>
        <table className="w-full min-w-[540px] border-collapse md:min-w-[680px] text-sm">
          <thead>
            <tr className="bg-[#f9fafb] dark:bg-muted">
              <th scope="col" className="sticky start-0 z-10 w-[132px] bg-[#f9fafb] px-3 sm:px-4 md:w-[34%] py-3.5 text-start font-semibold text-[#101828] dark:bg-muted dark:text-foreground">
                {compare.feature}
              </th>
              {plans.map((plan) => (
                <th
                  key={plan.key}
                  scope="col"
                  className={cn(
                    "px-3 py-3.5 text-center font-semibold",
                    plan.badge ? "bg-[#fff0e0] text-[#b34700] dark:bg-primary/15 dark:text-primary" : "text-[#101828] dark:text-foreground",
                  )}
                >
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compare.rows.map((row) => (
              <tr key={row.label} className="border-t border-[#e5e7eb] dark:border-border">
                <th scope="row" className="sticky start-0 z-10 bg-white px-3 py-3.5 text-start font-medium sm:px-4 text-[#101828] dark:bg-card dark:text-foreground">
                  {row.label}
                </th>
                {plans.map((plan) => {
                  const value = row.values[plan.key];
                  return (
                    <td key={plan.key} className={cn("px-3 py-3.5 text-center text-[#4a5565] dark:text-muted-foreground", plan.badge && "bg-[#fffaf5] dark:bg-primary/5")}>
                      {value ?? (
                        <>
                          <Minus aria-hidden className="mx-auto size-4 text-[#99a1af]" />
                          <span className="sr-only">{compare.notIncluded}</span>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const PANEL_ICONS: Record<PanelIcon, LucideIcon> = { shield: ShieldCheck, server: Server, wrench: Wrench };

const OnPremise = ({ panel, language }: { panel: TabPanel; language: string }) => (
  <div className="flex w-full flex-col items-center gap-10">
    <div className="flex w-full max-w-[820px] flex-col items-center gap-4 text-center">
      <h2 className={HEADING}>{panel.heading}</h2>
      <p className="text-base text-[#4a5565] dark:text-muted-foreground sm:text-lg rtl:text-sm rtl:sm:text-base">{panel.lead}</p>
    </div>

    <div className="grid w-full gap-5 md:grid-cols-3">
      {panel.cards.map((card) => {
        const Icon = PANEL_ICONS[card.icon];
        return (
          <div key={card.title} className="flex flex-col gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-6 dark:border-border dark:bg-card">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#fff3e8] dark:bg-primary/10">
              <Icon className="size-5 text-[#d56300]" />
            </div>
            <h3 className="text-lg font-semibold leading-snug text-[#101828] dark:text-foreground rtl:text-base">{card.title}</h3>
            <p className="text-base text-[#4a5565] dark:text-muted-foreground rtl:text-sm">{card.description}</p>
          </div>
        );
      })}
    </div>

    <div className="flex w-full flex-col gap-8 rounded-2xl border border-[#e5e7eb] bg-white p-6 dark:border-border dark:bg-card sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-5">
        <h3 className="text-xl font-semibold text-[#101828] dark:text-foreground rtl:text-lg">{panel.note.heading}</h3>
        <ul className="flex flex-col gap-4">
          {panel.note.items.map((item) => (
            <li key={item} className="flex items-start gap-1.5">
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-[#d56300]" />
              <span className="text-base text-[#4a5565] dark:text-muted-foreground rtl:text-sm">{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <Link
        href={contactHref(language, "pricing")}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#ff7900] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#e66d00]"
      >
        {panel.note.cta}
        <ArrowRight className="size-4 rtl:rotate-180" />
      </Link>
    </div>
  </div>
);

export default function AiotPricingPage() {
  const { isRTL, language } = useLanguage();
  const copy = PRICING_COPY[language] ?? PRICING_COPY.en;
  const [tab, setTab] = useState<PricingTabKey>("subscription");
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.location.hash === ON_PREMISE_HASH) setTab("onpremise");
  }, []);

  const choose = (next: PricingTabKey) => {
    setTab(next);
    // The address names the tab, so it can be shared.
    window.history.replaceState(null, "", next === "onpremise" ? ON_PREMISE_HASH : window.location.pathname + window.location.search);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-card" dir={isRTL ? "rtl" : "ltr"}>
      <LandingNavbar />

      <main>
        <section className="flex w-full flex-col items-center px-4 pb-14 pt-8 sm:px-6 sm:pb-20">
          <div className="flex w-full max-w-[1280px] flex-col gap-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              <Link href={localePath(language, "/pricing")} className="font-medium text-[#b34700] hover:underline dark:text-primary">
                {copy.breadcrumb.all}
              </Link>
              <ChevronRight className="size-4 text-[#99a1af] rtl:rotate-180" />
              <span aria-current="page" className="text-[#4a5565] dark:text-muted-foreground">{copy.breadcrumb.current}</span>
            </nav>

            <div className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-4 text-center">
              <h1 className="text-3xl font-bold text-[#101828] dark:text-foreground sm:text-[40px] sm:leading-normal rtl:text-2xl rtl:sm:text-[34px]">
                {copy.hero.title}
              </h1>
              <p className="text-lg text-[#4a5565] dark:text-muted-foreground rtl:text-base">{copy.hero.subtitle}</p>
            </div>

            <div
              ref={tabsRef}
              role="tablist"
              aria-label={copy.hero.title}
              className="mx-auto flex w-full max-w-md scroll-mt-24 gap-1 rounded-xl border border-[#e5e7eb] bg-[#f3f4f6] p-1 dark:border-border dark:bg-muted sm:w-auto sm:max-w-none"
            >
              {TABS.map((key) => (
                <button
                  key={key}
                  role="tab"
                  id={`tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls="pricing-panel"
                  onClick={() => choose(key)}
                  className={cn(
                    "min-h-10 flex-1 rounded-lg px-3 py-2 text-sm transition-colors sm:flex-none sm:px-6",
                    tab === key
                      ? "bg-white font-semibold text-[#101828] shadow-sm dark:bg-card dark:text-foreground"
                      : "text-[#4a5565] hover:text-[#101828] dark:text-muted-foreground dark:hover:text-foreground",
                  )}
                >
                  {copy.tabs[key]}
                </button>
              ))}
            </div>

            <div id="pricing-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
              {tab === "onpremise" ? (
                <OnPremise panel={copy.panels.onpremise} language={language} />
              ) : (
                <div className="flex flex-col gap-12">
                  <div>
                    <h2 className={HEADING}>{copy.plansHeading}</h2>
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {copy.plans.map((plan) => <PlanCard key={plan.key} plan={plan} language={language} />)}
                    </div>
                  </div>

                  <CompareTable copy={copy} />

                  <div className="flex flex-col gap-6 rounded-2xl bg-[#0a1424] p-6 text-white sm:p-8 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="text-2xl font-bold rtl:text-xl rtl:sm:text-2xl">{copy.band.heading}</h2>
                      <p className="mt-2 text-white/75">{copy.band.body}</p>
                    </div>
                    <button
                      onClick={() => {
                        choose("onpremise");
                        tabsRef.current?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#ff7900] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#e66d00]"
                    >
                      {copy.band.cta}
                      <ArrowRight className="size-4 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <PricingFaq heading={copy.faq.heading} items={copy.faq.items} />
        <CtaSection />
      </main>

      <LandingFooter />
    </div>
  );
}
