"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, Check, CreditCard, Server, type LucideIcon } from "lucide-react";

import { CtaSection } from "@/components/CtaSection";
import { LandingFooter } from "@/components/LandingFooter";
import { LandingNavbar } from "@/components/LandingNavbar";
import { PricingFaq } from "@/components/PricingFaq";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { contactHref } from "@/lib/contact-link";
import { PRICING_HUB_COPY, type ModelKey, type ProductKey } from "@/lib/pricing-hub";
import { localePath } from "@/lib/seo";
import { cn } from "@/lib/utils";

import cloud from "@/src/assets/p-ddos-2.jpg";
import gpu from "@/src/assets/p-edge-1.jpg";
import inference from "@/src/assets/p-insight-hero.jpg";
import aiot from "@/src/assets/f-monitoring-hero.jpg";
import onPremise from "@/src/assets/p-ddos-3.jpg";
import hero from "@/src/assets/p-platform-hero.jpg";

/* ------------------------------------------------------------------ */
/* The general pricing page: the ways to pay, then a door to each       */
/* product's own pricing. It keeps the landings' rhythm (full-bleed     */
/* hero, cards, a dark band, FAQ, closing CTA). Every string comes from */
/* lib/pricing-hub.ts, one block per locale.                            */
/* ------------------------------------------------------------------ */

const MODEL_ICONS: Record<ModelKey, LucideIcon> = { subscription: CreditCard, payg: BarChart3, onpremise: Server };
const PRODUCT_IMAGES: Record<ProductKey, StaticImageData> = { aiot, inference, cloud, gpu };

const H2 = "text-center text-3xl font-bold text-foreground md:text-4xl rtl:text-2xl rtl:md:text-3xl";

export default function PricingPage() {
  const { isRTL, language } = useLanguage();
  const copy = PRICING_HUB_COPY[language] ?? PRICING_HUB_COPY.en;
  const numerals = language === "fa" ? "fa-IR" : language === "ar" ? "ar-EG" : "en";
  const contact = contactHref(language, "pricing");

  return (
    <div className="min-h-screen bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <LandingNavbar overlay />

      <main>
        {/* ------------------------------- Hero ------------------------------ */}
        <section className="relative isolate flex min-h-[56vh] items-center overflow-hidden pt-16">
          <Image src={hero} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,16,32,0.92)_0%,rgba(8,16,32,0.78)_45%,rgba(8,16,32,0.45)_100%)] rtl:bg-[linear-gradient(270deg,rgba(8,16,32,0.92)_0%,rgba(8,16,32,0.78)_45%,rgba(8,16,32,0.45)_100%)]"
          />
          <div className="container relative z-10 mx-auto px-4 py-16 md:py-20">
            <div className="max-w-3xl">
              <span className="mb-5 inline-block rounded-full border border-primary/50 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                {copy.hero.badge}
              </span>
              <h1 className="mb-5 text-4xl font-bold leading-tight text-white md:text-5xl rtl:text-3xl rtl:leading-snug rtl:md:text-5xl">
                {copy.hero.title}
              </h1>
              <p className="mb-8 text-lg text-white/80 rtl:text-base rtl:md:text-lg">{copy.hero.description}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 px-7 text-base font-semibold">
                  <a href="#products">
                    {copy.hero.primary}
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 border-white/40 bg-white/5 px-7 text-base text-white hover:bg-white/15 hover:text-white"
                >
                  <Link href={contact}>{copy.hero.secondary}</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------ Models ----------------------------- */}
        <section className="bg-card py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className={cn(H2, "mb-3")}>{copy.models.heading}</h2>
            <p className="mb-10 text-center text-muted-foreground">{copy.models.subheading}</p>
            <div className="grid gap-5 md:grid-cols-3">
              {copy.models.items.map((model) => {
                const Icon = MODEL_ICONS[model.key];
                return (
                  <div key={model.key} className="flex flex-col rounded-2xl border border-border bg-background p-6">
                    <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mb-2 text-lg font-bold text-foreground">{model.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{model.text}</p>
                    <p className="mt-auto pt-4 text-sm font-medium text-[#b34700] dark:text-primary">{model.best}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ----------------------------- Products ---------------------------- */}
        <section id="products" className="scroll-mt-16 bg-background py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className={cn(H2, "mb-3")}>{copy.products.heading}</h2>
            <p className="mb-10 text-center text-muted-foreground">{copy.products.subheading}</p>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {copy.products.items.map((product) => {
                const published = !!product.href;
                return (
                  <Link
                    key={product.key}
                    href={product.href ? localePath(language, product.href) : contact}
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      published ? "border-primary/60" : "border-border",
                    )}
                  >
                    <div className="relative h-36 overflow-hidden">
                      <Image
                        src={PRODUCT_IMAGES[product.key]}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0a1424]/80 to-transparent" />
                      <span
                        className={cn(
                          "absolute bottom-3 start-4 rounded-full px-3 py-1 text-xs font-semibold",
                          published ? "bg-primary text-white" : "bg-white/15 text-white backdrop-blur-sm",
                        )}
                      >
                        {published ? copy.products.from : copy.products.pending}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      {/* Product names are English in every language. */}
                      <h3 className="text-xl font-bold text-foreground"><bdi>{product.name}</bdi></h3>
                      <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
                      <ul className="mt-4 space-y-2">
                        {product.points.map((point) => (
                          <li key={point} className="flex items-start gap-2 text-sm text-foreground/80">
                            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                            {point}
                          </li>
                        ))}
                      </ul>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-[#b34700] dark:text-primary">
                        {published ? copy.products.see : copy.products.ask}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ------------------------------- Steps ----------------------------- */}
        <section className="bg-card py-16 md:py-20">
          <div className="container mx-auto px-4">
            <h2 className={cn(H2, "mb-10")}>{copy.steps.heading}</h2>
            <ol className="grid gap-5 md:grid-cols-3">
              {copy.steps.items.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
                    {(i + 1).toLocaleString(numerals)}
                  </span>
                  <div>
                    <h3 className="mb-1.5 text-base font-bold text-foreground">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------- On-premise --------------------------- */}
        <section className="bg-card px-4 pb-6">
          <div className="container mx-auto grid overflow-hidden rounded-3xl bg-[#0a1424] p-0 text-white lg:grid-cols-2">
            <div className="p-6 sm:p-10">
              <h2 className="text-2xl font-bold md:text-3xl rtl:text-xl rtl:md:text-2xl">{copy.onpremise.heading}</h2>
              <p className="mt-3 text-white/75">{copy.onpremise.body}</p>
              <ul className="mt-6 space-y-3">
                {copy.onpremise.points.map((point) => (
                  <li key={point} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="mt-8 h-12 px-7 text-base font-semibold">
                <Link href={`${localePath(language, "/pricing/aiot")}#on-premise`}>
                  {copy.onpremise.cta}
                  <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                </Link>
              </Button>
            </div>
            <div className="relative min-h-56">
              <Image src={onPremise} alt="" fill sizes="(max-width: 1024px) 100vw, 640px" className="object-cover" />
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
