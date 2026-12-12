import { Fragment } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trophy, X } from "lucide-react";
import { localizeDigits, useAppLanguage } from "@/shared/i18n/appLanguage";
import { cn } from "@/shared/lib/utils";
import { useChallengeT } from "./i18n";
import { CHALLENGE_PATH, MAX_POINTS, THRESHOLDS, useChallenge, useStripClosed, type StepKey } from "./store";

/* The challenge's small pieces, shown outside its own page: a pill in the
   header, a card on Home and a strip atop each AIoT product's overview.
   Before the week (5 to 11 Dey) they announce the start; during it they show
   progress; after it they stay only for a workspace that took part, so its
   codes are still one click away. */

export const STEP_TITLE: Record<StepKey, string> = {
  first_telemetry: "First data",
  dashboard_chart: "Build a dashboard",
  other_day: "Data on another day",
  second_metric: "Second metric",
  alarm_raised: "Test alarm",
};

export const STEP_HINT: Record<StepKey, string> = {
  first_telemetry: "A device in this workspace sends its first message.",
  dashboard_chart: "A dashboard shows a chart of that device's data.",
  other_day: "Data arrives on a different day, Tehran time.",
  second_metric: "The dashboard shows two different fields, like temperature and humidity.",
  alarm_raised: "An alarm fires for the device in the panel.",
};

export function useDigits() {
  const lang = useAppLanguage();
  return (v: string | number) => localizeDigits(lang, v);
}

/** The points bar, with a tick at each reward threshold. */
export function PointsBar({ points, className }: { points: number; className?: string }) {
  const pct = Math.min(100, (points / MAX_POINTS) * 100);
  return (
    <div className={cn("relative h-2 rounded-full bg-primary/15", className)} role="progressbar" aria-valuemin={0} aria-valuemax={MAX_POINTS} aria-valuenow={points}>
      <div className="absolute inset-y-0 start-0 rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
      {THRESHOLDS.filter((v) => v < MAX_POINTS).map((v) => (
        <span
          key={v}
          className="absolute -top-1 h-4 w-0.5 rounded bg-primary/60"
          style={{ insetInlineStart: `${(v / MAX_POINTS) * 100}%` }}
          aria-hidden
        />
      ))}
    </div>
  );
}

/** A ring for the header pill. */
function Ring({ points }: { points: number }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  const done = Math.min(1, points / MAX_POINTS);
  return (
    <svg viewBox="0 0 20 20" className="size-5 -rotate-90" aria-hidden>
      <circle cx="10" cy="10" r={r} fill="none" strokeWidth="3" className="stroke-primary/20" />
      <circle cx="10" cy="10" r={r} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary" strokeDasharray={`${c * done} ${c}`} />
    </svg>
  );
}

export function ChallengeHeaderPill() {
  const { enabled, view } = useChallenge();
  const t = useChallengeT();
  const d = useDigits();
  if (!enabled || (view.phase === "ended" && !view.enrolled)) return null;
  return (
    <Link
      to={CHALLENGE_PATH}
      className="hidden h-10 shrink-0 items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 sm:flex"
      aria-label={t("Paapeli challenge")}
    >
      {view.enrolled ? <Ring points={view.points} /> : <Trophy className="size-4" />}
      <span>{t("Challenge")}</span>
      {view.phase === "before" && <span className="text-xs font-medium">{t("from 26 Dec")}</span>}
      {view.enrolled && (
        <span dir="ltr" className="tabular-nums">
          {d(view.points)}/{d(MAX_POINTS)}
        </span>
      )}
    </Link>
  );
}

export function ChallengeHomeCard() {
  const { enabled, view } = useChallenge();
  const t = useChallengeT();
  const d = useDigits();
  const navigate = useNavigate();
  if (!enabled || (view.phase === "ended" && !view.enrolled)) return null;
  const [r60, r120] = view.rewards;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-primary/40 bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Trophy className="size-5 text-primary" />
        <h2 className="text-sm font-bold text-foreground">{t("From sensor to dashboard")}</h2>
      </div>
      {view.enrolled ? (
        <>
          <PointsBar points={view.points} />
          <p className="text-sm font-bold text-primary">{t("{points} of {max} points", { points: d(view.points), max: d(MAX_POINTS) })}</p>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {t("Send your device's data, build a dashboard and complete the AIoT challenge step by step.")}
          </p>
          <p className="text-xs font-semibold text-foreground">
            {view.phase === "before" ? t("Saturday 26 December to Friday 1 January") : t("Until Friday 1 January, 23:59")}
          </p>
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        <RewardChip label={t("80% off AIoT packages for 3 months")} reached={r60.status !== "locked"} threshold={t("{points} points", { points: d(60) })} />
        <RewardChip label={t("50% off AI Inference for 3 months")} reached={r120.status !== "locked"} threshold={t("{points} points", { points: d(120) })} teal />
      </div>
      {view.enrolled && view.next && (
        <p className="text-xs text-muted-foreground">{t("Next step: {step}", { step: t(STEP_TITLE[view.next.key]) })}</p>
      )}
      <button
        type="button"
        onClick={() => navigate(CHALLENGE_PATH)}
        className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        {view.enrolled ? t("Continue the challenge") : view.phase === "before" ? t("Get ready") : t("Start the challenge")}
      </button>
    </div>
  );
}

function RewardChip({ label, reached, threshold, teal }: { label: string; reached: boolean; threshold: string; teal?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 rounded-xl px-2.5 py-2 text-xs",
        teal ? "bg-teal-500/10 text-teal-700 dark:text-teal-300" : "bg-primary/10 text-primary",
      )}
    >
      <span className="font-bold">{threshold}{reached ? " ✓" : ""}</span>
      <span className="leading-snug">{label}</span>
    </div>
  );
}

/** Atop an AIoT product's overview. Closable; the header pill remains. */
export function ChallengeStrip() {
  const { enabled, view } = useChallenge();
  const [closed, close] = useStripClosed();
  const t = useChallengeT();
  const d = useDigits();
  if (!enabled || closed || (view.phase === "ended" && !view.enrolled)) return null;
  const r60 = view.rewards[0];
  const note =
    r60.status === "claimable" || r60.status === "issued"
      ? t("80% off AIoT packages for 3 months")
      : view.next
        ? t("Next step: {step}", { step: t(STEP_TITLE[view.next.key]) })
        : t("You completed the challenge!");
  return (
    <div className="mx-4 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-primary/30 bg-gradient-to-l from-primary/10 to-card px-4 py-3 lg:mx-6">
      <span className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Trophy className="size-4 text-primary" />
        {t("Paapeli challenge")}
      </span>
      {view.enrolled ? (
        <>
          <PointsBar points={view.points} className="w-40" />
          <span className="text-sm font-bold text-primary" dir="ltr">
            {d(view.points)}/{d(MAX_POINTS)}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{note}</span>
        </>
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          {/* Each part is isolated: a Latin name (AIoT) next to the separator
              would otherwise pull the next part's number across it in RTL. */}
          {[
            ...(view.phase === "before" ? [t("Starts Saturday 26 December")] : []),
            t("80% off AIoT packages for 3 months"),
            t("50% off AI Inference for 3 months"),
          ].map((part, i) => (
            <Fragment key={part}>
              {i > 0 && " · "}
              <bdi>{part}</bdi>
            </Fragment>
          ))}
        </span>
      )}
      <Link to={CHALLENGE_PATH} className="rounded-xl bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
        {view.enrolled ? t("View") : view.phase === "before" ? t("Get ready") : t("Start the challenge")}
      </Link>
      <button type="button" onClick={close} className="rounded-lg p-1 text-muted-foreground hover:bg-muted" aria-label={t("Close")}>
        <X className="size-4" />
      </button>
    </div>
  );
}
