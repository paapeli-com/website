import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FeedbackDialog, type FeedbackKind } from "@/shell/FeedbackDialog";
import { BookOpen, CheckCircle2, ChevronDown, Clock, Cpu, FlaskConical, Lock, MessageSquareWarning, Lightbulb, Radio, Sparkles, Trophy } from "lucide-react";
import { useGetMyPhoneQuery } from "@paapeli/api";
import { solutionPath } from "@paapeli/brand/config";
import { toast } from "@/shared/lib/toast";
import { formatDate } from "@/shared/lib/formatDate";
import { cn } from "@/shared/lib/utils";
import { useAppLanguage } from "@/shared/i18n/appLanguage";
import { useChallengeT } from "./i18n";
import { PointsBar, STEP_HINT, STEP_TITLE, useDigits } from "./components";
import { MAX_POINTS, PREVIEWS, useChallenge, type Preview, type RewardView, type StepKey } from "./store";

/* Each step's help is the panel's own tutorial for that task on
   docs.paapeli.com, in the page's language, so it stays useful after the
   campaign. The anchors are explicit heading ids, the same in every language. */
const GUIDE: Record<StepKey, string> = {
  first_telemetry: "connect-first-device#create-the-device",
  dashboard_chart: "dashboards#add-a-widget",
  other_day: "connect-first-device#see-the-data",
  second_metric: "dashboards#add-a-widget",
  alarm_raised: "alarms-and-notifications#create-a-rule",
};
const guideUrl = (lang: string, step: StepKey) =>
  `https://docs.paapeli.com/${lang === "en" ? "" : `${lang}/`}docs/Tutorials/${GUIDE[step]}`;

const PREVIEW_LABEL: Record<Preview, string> = {
  not_started: "Not started",
  not_invited: "Not invited",
  p0: "0 points",
  p30: "30 points",
  p60: "60 points",
  virtual60: "60, virtual only",
  p120: "120 points",
};

/* /Home/challenge: the challenge for the active workspace. It sits under
   Home because it spans every AIoT product, so no product's sidebar holds it. */
export default function ChallengePage() {
  const { enabled, view, preview, setPreview, enroll, claim } = useChallenge();
  const t = useChallengeT();
  const d = useDigits();
  const lang = useAppLanguage();
  const navigate = useNavigate();
  const phone = useGetMyPhoneQuery(enabled && view.enrolled);
  const phoneVerified = !!phone.data?.verified;
  const [feedback, setFeedback] = useState<FeedbackKind | null>(null);

  if (!enabled) return <Navigate to="/Home" replace />;

  const soon = () => toast.info(t("Coming soon."));
  const [r60, r120] = view.rewards;
  const complete = view.enrolled && view.points >= MAX_POINTS;
  // Account settings opens with the phone field lit, so it is plain where the number goes.
  const verifyPhone = () => navigate("/Home/account-settings?focus=phone&from=challenge");
  const addRealDevice = `${solutionPath("SmartFactory")}/devices/new`;

  return (
    <div data-uniform-type className="mx-auto flex max-w-5xl flex-col gap-5 p-4 lg:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Trophy className="size-4" />
            {t("Paapeli challenge")}
          </span>
          <h1 className="text-lg font-bold text-foreground">{t("From sensor to dashboard")}</h1>
        </div>
      </header>

      {/* Mock data: the campaign service is not connected. Staging only, like the page itself. */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <FlaskConical className="size-4" />
        <span className="font-semibold">{t("Preview data")}</span>
        <span className="hidden md:inline">{t("Staging only: the campaign service isn't connected yet. Pick a state to preview.")}</span>
        {/* A plain select with its own chevron: the factory Select reads the
            factory's language context, which this page (under Home) is outside of. */}
        <div className="relative ms-auto">
          <select
            value={preview}
            onChange={(e) => setPreview(e.target.value as Preview)}
            className="h-8 min-w-[160px] appearance-none rounded-lg border border-border bg-card pe-8 ps-3 text-xs text-foreground outline-none focus:border-primary"
          >
            {PREVIEWS.map((p) => (
              <option key={p} value={p}>{t(PREVIEW_LABEL[p])}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {!view.invited ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-10 text-center">
          <Lock className="size-8 text-muted-foreground" />
          <h2 className="text-lg font-bold">{t("Early access is for invited people only")}</h2>
          <p className="text-sm text-muted-foreground">{t("The challenge opens to everyone on 1 Dey. We'll email you when it does.")}</p>
        </section>
      ) : (
        <>
          {complete ? (
            <section className="flex flex-col gap-2 rounded-2xl border-2 border-primary/40 bg-primary/5 p-6">
              <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <Sparkles className="size-5 text-primary" />
                {t("You completed the challenge!")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("From the first message to a dashboard and an alarm, you built it all in your own workspace.")}</p>
              {view.deviceName && <p className="text-sm">{t("Device: {name}", { name: view.deviceName })}</p>}
              <Link to={`${solutionPath("SmartFactory")}/dashboard`} className="mt-1 w-fit rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
                {t("View dashboard")}
              </Link>
            </section>
          ) : view.enrolled ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-bold text-primary">{t("{points} of {max} points", { points: d(view.points), max: d(MAX_POINTS) })}</span>
              </div>
              <PointsBar points={view.points} className="h-3" />
              {view.virtualOnly && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted px-3 py-2">
                  <p className="min-w-[220px] flex-1 text-sm text-muted-foreground">
                    {t("All five steps are done with a virtual device, at half points. Add a real device and redo them with it: each step you redo earns its full points, up to 120.")}
                  </p>
                  <Link to={addRealDevice} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">
                    {t("Add a real device")}
                  </Link>
                </div>
              )}
            </section>
          ) : (
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
              <p className="text-sm text-muted-foreground">{t("Send your device's data, build a dashboard and complete the AIoT challenge step by step.")}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <PathCard icon={Cpu} title={t("I have a real device")} text={t("Connect an ESP32 or any board over MQTT. Reaches 120 points.")} />
                <PathCard icon={Radio} title={t("Start with a virtual device")} text={t("No board yet? The panel sends data for you. Up to 60 points.")} />
              </div>
              <button
                type="button"
                onClick={enroll}
                className="mx-auto mt-3 h-11 w-full max-w-sm rounded-xl bg-primary px-8 text-base font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                {t("Start the challenge")}
              </button>
            </section>
          )}

          <section className="grid gap-3 md:grid-cols-2">
            <RewardCard
              reward={r60}
              stage={t("{points}-point stage", { points: d(60) })}
              title={t("80% off AIoT packages for 3 months")}
              text={t("Reach 60 points and buy any AIoT package at 80% off, for three months in a row.")}
              worth={t("Worth up to 11,952,000 Toman: three months of the Pro package.")}
              congrats={t("Congratulations! You have won 80% off AIoT packages for 3 months.")}
              enrolled={view.enrolled}
              phoneVerified={phoneVerified}
              onClaim={() => claim("aiot_80")}
              onVerify={verifyPhone}
              action={{ label: t("Choose an AIoT package"), onClick: soon }}
              date={(iso) => formatDate(iso, lang)}
            />
            <RewardCard
              reward={r120}
              teal
              stage={t("{points}-point stage", { points: d(120) })}
              title={t("50% off AI Inference for 3 months")}
              text={t("Finish all five steps with a real device and every AI Inference package you buy for three months is half price.")}
              congrats={t("Congratulations! You have won 50% off AI Inference for 3 months.")}
              enrolled={view.enrolled}
              phoneVerified={phoneVerified}
              onClaim={() => claim("ai_inference_50")}
              onVerify={verifyPhone}
              date={(iso) => formatDate(iso, lang)}
            />
          </section>

          {view.enrolled && (
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {view.steps.map((step) => {
                const isNext = view.next?.key === step.key;
                return (
                  <div
                    key={step.key}
                    className={cn(
                      "flex flex-col gap-2 rounded-2xl border bg-card p-4",
                      step.done && "border-emerald-500/40 bg-emerald-500/5",
                      isNext && "border-2 border-primary",
                      !step.done && !isNext && "border-border opacity-80",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm font-bold">
                      {t(STEP_TITLE[step.key])}
                      {step.done && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />}
                    </span>
                    <span className="text-xs text-muted-foreground">{t(STEP_HINT[step.key])}</span>
                    {step.done ? (
                      <span className="mt-auto text-xs font-semibold text-primary">
                        {step.viaVirtual
                          ? `${t("Done with a virtual device")} · +${d(step.earned)}`
                          : `${t("Done")} · +${d(step.earned)}`}
                      </span>
                    ) : (
                      <span className="mt-auto flex flex-col text-xs font-semibold text-primary">
                        <span>{t("{points} points with a real device", { points: d(step.pointsReal) })}</span>
                        <span className="font-medium text-muted-foreground">
                          {t("{points} points with a virtual device", { points: d(step.pointsVirtual) })}
                        </span>
                      </span>
                    )}
                    {step.done && step.viaVirtual && (
                      <span className="text-xs text-muted-foreground">
                        {t("+{points} more with a real device", { points: d(step.pointsReal - step.pointsVirtual) })}
                      </span>
                    )}
                    {isNext &&
                      (step.path ? (
                        <Link to={step.path} className="rounded-lg bg-primary px-3 py-1.5 text-center text-xs font-semibold text-primary-foreground hover:opacity-90">
                          {t("Open")}
                        </Link>
                      ) : (
                        <span className="flex items-center justify-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                          <Clock className="size-3.5" />
                          {t("Come back tomorrow")}
                        </span>
                      ))}
                    {/* Help sits under the action, on every step. */}
                    <a
                      href={guideUrl(lang, step.key)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-fit items-center gap-1 self-center text-xs font-medium text-foreground hover:underline"
                    >
                      <BookOpen className="size-3.5" />
                      {t("Guide")}
                    </a>
                  </div>
                );
              })}
            </section>
          )}

          <footer className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setFeedback("bug")} className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <MessageSquareWarning className="size-4" />
              {t("Report a problem")}
            </button>
            <button type="button" onClick={() => setFeedback("feature")} className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <Lightbulb className="size-4" />
              {t("Request a feature")}
            </button>
          </footer>
          {feedback && <FeedbackDialog kind={feedback} onClose={() => setFeedback(null)} />}
        </>
      )}
    </div>
  );
}

function PathCard({ icon: Icon, title, text }: { icon: typeof Cpu; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-xl border border-border p-4">
      <Icon className="size-5 shrink-0 text-primary" />
      <div className="flex flex-col gap-1">
        <span className="text-sm font-bold">{title}</span>
        <span className="text-xs text-muted-foreground">{text}</span>
      </div>
    </div>
  );
}

function RewardCard({
  reward,
  stage,
  title,
  text,
  worth,
  congrats,
  teal,
  enrolled,
  phoneVerified,
  onClaim,
  onVerify,
  action,
  date,
}: {
  reward: RewardView;
  stage: string;
  title: string;
  text: string;
  /** The discount in Toman. Left out until the package has a price. */
  worth?: string;
  congrats: string;
  teal?: boolean;
  enrolled: boolean;
  phoneVerified: boolean;
  onClaim: () => void;
  onVerify: () => void;
  action?: { label: string; onClick: () => void };
  date: (iso: string) => string;
}) {
  const t = useChallengeT();
  const d = useDigits();
  const tone = teal
    ? "border-teal-500/40 bg-teal-500/5"
    : "border-primary/40 bg-primary/5";
  const big = teal ? "text-teal-600 dark:text-teal-400" : "text-primary";
  const btn = "h-9 w-fit rounded-xl px-4 text-sm font-semibold hover:opacity-90";
  const solid = teal ? "bg-teal-600 text-white" : "bg-primary text-primary-foreground";
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-2xl border-2 p-5 transition-opacity",
        tone,
        reward.status === "locked" && "border-border bg-muted/40 opacity-60 saturate-50",
      )}
    >
      <span className={cn("text-sm font-bold", reward.status === "locked" ? "text-muted-foreground" : big)}>{stage}</span>
      <span className="text-base font-bold text-foreground">{title}</span>
      <span className="text-sm text-muted-foreground">{text}</span>
      {worth && <span className="text-sm font-bold text-foreground">{worth}</span>}
      {enrolled && reward.status === "locked" && (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5" />
          {t("Reach {points} points", { points: d(reward.threshold) })}
        </span>
      )}
      {reward.status !== "locked" && (
        <span className="text-sm font-semibold text-foreground">{congrats}</span>
      )}
      {reward.status === "claimable" &&
        (phoneVerified ? (
          <button type="button" onClick={onClaim} className={cn(btn, solid)}>{t("Get the code")}</button>
        ) : (
          <>
            <span className="text-xs text-muted-foreground">{t("Verify your mobile number to receive the code.")}</span>
            <button type="button" onClick={onVerify} className={cn(btn, solid)}>{t("Verify your phone number")}</button>
          </>
        ))}
      {reward.status === "issued" && reward.code && (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-current/30 bg-card px-3 py-2">
            <span className="text-xs text-muted-foreground">{t("Your discount code")}</span>
            <span dir="ltr" className="font-mono text-base font-bold tracking-wider text-foreground">{reward.code}</span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(reward.code!).then(
                  () => toast.success(t("Code copied.")),
                  () => toast.error(t("Copy it by hand: the browser did not allow copying.")),
                );
              }}
              className="ms-auto rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
            >
              {t("Copy")}
            </button>
          </div>
          {reward.expiresAt && (
            <span className="text-xs text-muted-foreground">{t("Valid until {date}", { date: date(reward.expiresAt) })}</span>
          )}
          {action && (
            <button type="button" onClick={action.onClick} className={cn(btn, solid, "outline-none focus-visible:ring-2 focus-visible:ring-primary/50")}>
              {action.label}
            </button>
          )}
        </>
      )}
    </div>
  );
}
