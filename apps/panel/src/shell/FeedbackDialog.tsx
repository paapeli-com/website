import { useEffect, useRef, useState } from "react";
import { Bug, ImagePlus, Lightbulb, Loader2, X } from "lucide-react";
import { useSendFeedbackMutation } from "@paapeli/api";
import { toast } from "@/shared/lib/toast";
import { useShellT } from "@/shared/i18n/shell";
import { useAppLanguage } from "@/shared/i18n/appLanguage";
import { cn } from "@/shared/lib/utils";

export type FeedbackKind = "bug" | "feature";

const MAX_MESSAGE = 4000;
const MAX_SCREENSHOT = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/* "Report a problem" and "Request a feature": one dialog, the kind switchable
   inside it. POST /feedback emails the team from the signed-in account with
   the page and workspace attached, so the person only writes what happened. */
export function FeedbackDialog({
  kind: initialKind,
  workspaceName,
  onClose,
}: {
  kind: FeedbackKind;
  workspaceName?: string;
  onClose: () => void;
}) {
  const t = useShellT();
  const language = useAppLanguage();
  const send = useSendFeedbackMutation();
  const [kind, setKind] = useState<FeedbackKind>(initialKind);
  const [message, setMessage] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    textRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error(t("Attach a PNG, JPEG, WebP or GIF image."));
      return;
    }
    if (file.size > MAX_SCREENSHOT) {
      toast.error(t("The screenshot is over 5 MB."));
      return;
    }
    setScreenshot(file);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (send.isPending) return;
    if (!message.trim()) {
      toast.error(t("Write a few words first."));
      textRef.current?.focus();
      return;
    }
    send.mutate(
      {
        kind,
        message: message.trim(),
        page: window.location.pathname,
        workspaceName,
        language,
        screenshot,
      },
      {
        onSuccess: () => {
          toast.success(kind === "bug" ? t("Thanks. The team has your report.") : t("Thanks. The team has your idea."));
          onClose();
        },
        onError: (err) => {
          const status = (err as { response?: { status?: number } })?.response?.status;
          toast.error(
            status === 429
              ? t("You have sent a lot in the last hour. Please try again later.")
              : status === 413 || status === 415
                ? t("Attach a PNG, JPEG, WebP or GIF image of up to 5 MB.")
                : t("That didn't go through. Please try again."),
          );
        },
      },
    );
  };

  const kinds: { id: FeedbackKind; label: string; icon: typeof Bug }[] = [
    { id: "bug", label: t("Report a problem"), icon: Bug },
    { id: "feature", label: t("Request a feature"), icon: Lightbulb },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={kind === "bug" ? t("Report a problem") : t("Request a feature")}
        className="relative w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-lg"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("Close")}
          className="absolute top-4 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ltr:right-4 rtl:left-4"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-base font-bold text-foreground">
          {kind === "bug" ? t("Report a problem") : t("Request a feature")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {kind === "bug"
            ? t("Tell us what happened and what you expected. The page you are on is sent with it.")
            : t("Tell us what you would like Paapeli to do, and what it would help you with.")}
        </p>

        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          <div className="inline-flex w-fit rounded-xl bg-muted p-1">
            {kinds.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setKind(id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  kind === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">
              {kind === "bug" ? t("What went wrong?") : t("Your idea")}
            </span>
            <textarea
              ref={textRef}
              value={message}
              maxLength={MAX_MESSAGE}
              rows={5}
              dir="auto"
              onChange={(e) => setMessage(e.target.value)}
              className="w-full resize-y rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
            >
              <ImagePlus className="size-4" />
              {screenshot ? t("Change screenshot") : t("Attach a screenshot (optional)")}
            </button>
            {screenshot && (
              <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <span className="max-w-[180px] truncate" dir="ltr">{screenshot.name}</span>
                <button type="button" onClick={() => setScreenshot(null)} aria-label={t("Remove")} className="rounded p-0.5 hover:bg-muted">
                  <X className="size-3.5" />
                </button>
              </span>
            )}
            <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(",")} hidden onChange={pickFile} />
          </div>

          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              disabled={send.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {send.isPending && <Loader2 className="size-4 animate-spin" />}
              {send.isPending ? t("Sending…") : t("Send")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
