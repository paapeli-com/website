import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Wallet, type LucideIcon } from "lucide-react";
import { AI_INFERENCE_BASE, WALLET_PATH } from "@/shell/nav/aiInferenceNav";
import { KpiSection } from "@/features/factory/components/panel/KpiSection";
import { cn } from "@/shared/lib/utils";
import { useT } from "./i18n";
import { useBillingCurrency } from "@/shared/lib/billingCurrency";
import { localizeDigits, useAppLanguage } from "@/shared/i18n/appLanguage";

/* AI Inference's own small pieces.
 *
 * Everything with behaviour — the list toolbar, tables, dialogs, form
 * controls — comes from the shared component families this panel already has.
 * What lives here is the handful of arrangements this product's design asks
 * for and nothing else does: the metric card with a tinted icon, the page
 * header with its project picker, and the preview footer.
 */

/** Digits in the reader's script, for anything counted. */
export function useNum() {
  const language = useAppLanguage();
  return (value: number | string) => localizeDigits(language, value);
}

/** A price or a token count, grouped, in the reader's digits. */
export function useAmount() {
  const num = useNum();
  return (value: number) => num(value.toLocaleString("en-US"));
}

/* The currency this account is billed in. Prices here used to say Toman in
   every language, including Arabic, which quoted a Qatari customer in the
   wrong money. The name comes from the account now. */
export function useCurrency() {
  return useBillingCurrency().name;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-lg border bg-card p-6 shadow-sm", className)}>
      {children}
    </div>
  );
}

const TONES = {
  brand: "bg-primary/10 text-primary",
  blue: "bg-sky-500/10 text-sky-500",
  violet: "bg-violet-500/10 text-violet-500",
  emerald: "bg-emerald-500/10 text-emerald-600",
  muted: "bg-muted text-muted-foreground",
} as const;

export type Tone = keyof typeof TONES;

export function IconTile({ icon: Icon, tone = "brand", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", TONES[tone], className)}>
      <Icon className="size-[18px]" />
    </span>
  );
}

/* The Devices page's KPI card, the same in every product: a faint tint per
   tone, a small coloured icon beside the label, then the figure and its
   unit. No card is drawn differently from the others. With onClick it
   filters the list below, as the device cards do, and `selected` marks the
   filter that is on. */
const KPI_TONES: Record<Tone, { accent: string; bg: string }> = {
  brand: { accent: "text-primary", bg: "from-primary/10 to-transparent" },
  blue: { accent: "text-sky-500", bg: "from-sky-50 to-transparent dark:from-sky-500/10" },
  violet: { accent: "text-violet-500", bg: "from-violet-50 to-transparent dark:from-violet-500/10" },
  emerald: { accent: "text-emerald-500", bg: "from-emerald-50 to-transparent dark:from-emerald-500/10" },
  muted: { accent: "text-muted-foreground", bg: "from-muted/40 to-transparent" },
};

export function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  tone = "brand",
  foot,
  onClick,
  selected,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  icon: LucideIcon;
  tone?: Tone;
  foot?: ReactNode;
  onClick?: () => void;
  selected?: boolean;
}) {
  const k = KPI_TONES[tone];
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
        <Icon className={cn("h-3.5 w-3.5 shrink-0", k.accent)} />
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-xl font-bold leading-none text-foreground tabular-nums">{value}</span>
        {unit && <span className="text-[11px] text-muted-foreground">{unit}</span>}
      </div>
      {foot && <div className="mt-1 text-[11px] text-muted-foreground">{foot}</div>}
    </>
  );
  const cls = cn(
    "relative rounded-lg border bg-card bg-gradient-to-br px-3 py-2.5 text-start transition-all hover:shadow-sm",
    k.bg,
    selected ? "border-primary shadow-sm ring-2 ring-primary/20" : "border-border",
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Four across on a wide screen, two on a narrow one, and hidden or shown
    with the same toggle the device list has, remembered per page. */
export function MetricRow({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <KpiSection storageKey={`ai${pathname.replace(AI_INFERENCE_BASE, "").replace(/\//g, ".") || ".start"}`} className="mb-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
    </KpiSection>
  );
}

/** The Smart Infrastructure page header: a text-lg title and its actions on
    one line. `description` is kept for callers but, as there, not shown. */
export function PageHead({
  title,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 truncate text-lg font-bold text-foreground">{title}</h1>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={cn("rounded-lg border bg-card shadow-sm", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        {action}
      </div>
      <div className={cn("px-6 pb-6", bodyClassName)}>{children}</div>
    </div>
  );
}

const BADGES = {
  chat: "bg-primary/10 text-primary",
  code: "bg-primary/10 text-primary",
  embedding: "bg-violet-500/10 text-violet-600",
  ok: "bg-emerald-500/10 text-emerald-600",
  warn: "bg-primary/10 text-primary",
  bad: "bg-destructive/10 text-destructive",
  gray: "bg-muted text-muted-foreground",
} as const;

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof BADGES }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-medium", BADGES[tone])}>
      {children}
    </span>
  );
}

/** Label on one side, value on the other — the detail pages' workhorse. */
export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/60 py-3 last:border-0">
      <span className="text-[13.5px] text-muted-foreground">{label}</span>
      <span className="text-[13.5px] font-medium text-foreground">{value}</span>
    </div>
  );
}

/**
 * The line every AI Inference page ends on.
 *
 * It is not decoration. There is no inference service behind these screens
 * yet, and a page of prices and token counts that does not say so reads as a
 * bill. See lib/catalog.ts.
 */
export function PreviewFooter() {
  const t = useT();
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
        {t("All systems operational")}
      </span>
      <span>{t("Shared inference · Tehran")}</span>
    </div>
  );
}

/** The standing note that none of these figures were measured. */
export function PreviewNotice() {
  const t = useT();
  return (
    <p className="mt-2 text-center text-[11px] text-muted-foreground/80">
      {t("Illustrative models, prices and usage data · Not a live service")}
    </p>
  );
}

/**
 * Usage's three tabs. Requests and Limits & budget used to be sidebar rows of
 * their own; they are views of the same consumption, so they sit together
 * under one row now. Each tab is its own URL, so a refresh keeps it.
 */
export function UsageTabs() {
  const t = useT();
  const { pathname } = useLocation();
  const base = `${AI_INFERENCE_BASE}/usage`;
  const tabs = [
    { label: t("Usage"), to: base },
    { label: t("Requests"), to: `${base}/requests` },
    { label: t("Limits & budget"), to: `${base}/limits` },
  ];
  const current = pathname.replace(/\/+$/, "");
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((tab) => {
        const active = current === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            role="tab"
            aria-selected={active}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm transition-colors",
              active
                ? "border-primary font-semibold text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

/** Cost and balance are not kept here: one line and a link to the wallet. */
export function WalletLinkCard({ className }: { className?: string }) {
  const t = useT();
  return (
    <Link
      to={WALLET_PATH}
      className={cn(
        "group flex flex-col justify-between rounded-lg border border-border bg-card bg-gradient-to-br from-primary/10 to-transparent px-3 py-2.5 transition-all hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-muted-foreground">{t("Cost & balance")}</span>
        <Wallet className="h-3.5 w-3.5 shrink-0 text-primary" />
      </div>
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        {t("Open wallet in Cloud Management")}
        <ArrowUpRight className="size-4 rtl:-scale-x-100" />
      </span>
    </Link>
  );
}

/** The frame every page in this product sits in. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="p-4 lg:p-6">
      {children}
      <PreviewFooter />
      <PreviewNotice />
    </div>
  );
}
