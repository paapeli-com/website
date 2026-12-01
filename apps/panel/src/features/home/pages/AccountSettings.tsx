import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "@/shared/lib/toast";
import {
  Check, ChevronRight, Loader2, LogOut, Mail, Monitor, Paintbrush,
  Palette, Phone, Shield, Smartphone, User as UserIcon,
} from "lucide-react";
import { useDisplayName } from "@/shared/hooks/useDisplayName";
import { getCurrentUser, signOut as endSession } from "@paapeli/brand/session";
import {
  E164_PHONE_PATTERN, endServerSession, useGetMyPhoneQuery, useGetMyProfileQuery, useLogoutAllMutation,
  useRevokeSessionMutation, useSavePreferencesMutation, useSessionsQuery, useSetMyPhoneMutation,
  useUpdateMyProfileMutation, type AccountSession,
} from "@paapeli/api";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Switch } from "@/features/factory/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { useTheme } from "@paapeli/brand/theme";
import { useBrand, type AccentId } from "@/shell/BrandProvider";
import { useShellT } from "@/shared/i18n/shell";
import { APP_LANGUAGES, isRTLLanguage, setAppLanguage, useAppLanguage } from "@/shared/i18n/appLanguage";
import { cn } from "@/shared/lib/utils";
import { PhoneSmsNote, PhoneVerification } from "@/features/home/PhoneVerification";
import { AccountSecurity } from "@/features/home/AccountSecurity";

/* The account's own settings, at /Home/account-settings.
 *
 * It used to live under Smart Factory, which made a personal page look like a
 * property of one product. Anything that belongs to the person rather than to
 * a workspace or a product belongs under /Home, and this is the first of them.
 *
 * What is real: the display name (GET/PUT /users/me), the email from the
 * session, the phone contact method
 * (GET/PUT /users/me/contact-methods/phone) and its verification by a texted
 * code (see PhoneVerification), dark mode, the panel language, the accent
 * colour (stored on the account), the password, two-factor sign-in and the
 * recovery email (see AccountSecurity), the active sessions (GET
 * /auth/sessions, each one signed out with DELETE), signing out, and signing
 * out everywhere. Nothing here is kept in the browser alone: there is no
 * profile picture until the account can store one. */

/* The phone field holds the national number; +98 sits beside it, fixed. A
   leading 0 and Persian or Arabic digits are fine. A number typed with its own
   "+" (another country) is taken as it stands. */
const toLatinDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
function phoneToE164(input: string): string {
  const cleaned = toLatinDigits(input).replace(/[\s()-]/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0098")) return "+" + cleaned.slice(2);
  if (cleaned.startsWith("98") && cleaned.length === 12) return "+" + cleaned;
  return "+98" + cleaned.replace(/^0+/, "");
}
const phoneToNational = (e164: string) => (e164.startsWith("+98") ? e164.slice(3) : e164);

/** "Chrome", "Windows": enough to tell one's own devices apart, no more. */
function describeAgent(agent: string | null): { browser: string | null; os: string | null; mobile: boolean } {
  if (!agent) return { browser: null, os: null, mobile: false };
  const browser =
    /Edg\//.test(agent) ? "Edge"
    : /OPR\/|Opera/.test(agent) ? "Opera"
    : /Firefox\//.test(agent) ? "Firefox"
    : /Chrome\//.test(agent) ? "Chrome"
    : /Safari\//.test(agent) ? "Safari"
    : null;
  const os =
    /Android/.test(agent) ? "Android"
    : /iPhone|iPad|iPod/.test(agent) ? "iOS"
    : /Windows/.test(agent) ? "Windows"
    : /Mac OS X|Macintosh/.test(agent) ? "macOS"
    : /Linux/.test(agent) ? "Linux"
    : null;
  return { browser, os, mobile: /Mobile|Android|iPhone|iPad/.test(agent) };
}

const ACCENTS: { id: AccentId; label: string }[] = [
  { id: "paapeli", label: "Paapeli" },
  { id: "green", label: "Green" },
];

/** A titled block, the shape every card on this page takes. */
function Section({
  icon: Icon,
  title,
  children,
  className,
}: {
  icon: typeof Shield;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card p-5", className)}>
      <h2 className="mb-4 flex items-center gap-2.5 text-base font-bold text-foreground">
        <Icon className="size-4 text-primary" />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Label, hint and field, as the design lays a profile field out. */
function Field({
  icon: Icon,
  label,
  hint,
  children,
}: {
  icon: typeof Mail;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

export default function AccountSettings() {
  const t = useShellT();
  const navigate = useNavigate();
  const language = useAppLanguage();
  const isRTL = isRTLLanguage(language);
  const { dark, toggle: toggleDark } = useTheme();
  const { accent, setAccent, accentColor } = useBrand();
  const logoutAll = useLogoutAllMutation();
  const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);
  /* Arriving from "verify your phone number" (the challenge): the phone field is
     scrolled to and pulses for a few seconds, so it is plain where the number goes. */
  const [searchParams] = useSearchParams();
  const [phoneFlash, setPhoneFlash] = useState(false);
  const fromChallenge = searchParams.get("from") === "challenge";
  useEffect(() => {
    if (searchParams.get("focus") !== "phone") return;
    const field = document.getElementById("account-phone");
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    field?.focus({ preventScroll: true });
    setPhoneFlash(true);
    const timer = window.setTimeout(() => setPhoneFlash(false), 4000);
    return () => window.clearTimeout(timer);
  }, [searchParams]);
  const sessionsQuery = useSessionsQuery();
  const revokeSession = useRevokeSessionMutation();
  const locale = language === "fa" ? "fa-IR" : language === "ar" ? "ar" : "en-GB";
  const when = (iso: string) =>
    new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
  const signOutSession = (session: AccountSession) =>
    revokeSession.mutate(session.sessionId, {
      onSuccess: () => {
        if (session.current) void signOutHere();
      },
      onError: (err) => toast.error(apiErrorMessage(err, t("Could not sign out that session."))),
    });

  const currentUser = getCurrentUser();
  const username = (currentUser?.email ?? "").split("@")[0];
  const accountName = useDisplayName();
  const email = currentUser?.email ?? "";

  /* Seeded once from the profile (GET /users/me), never while the user types.
     It stays empty when the account has no name: seeding it with the email
     stand-in would let that be saved as the actual name. */
  const profileQuery = useGetMyProfileQuery();
  const updateProfile = useUpdateMyProfileMutation();
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [nameSeeded, setNameSeeded] = useState(false);
  useEffect(() => {
    if (nameSeeded || !profileQuery.data) return;
    setDisplayNameInput(profileQuery.data.displayName ?? "");
    setNameSeeded(true);
  }, [profileQuery.data, nameSeeded]);
  const nameTrimmed = displayNameInput.trim();

  /* A 404 means no number is set yet, so the field starts empty. It is seeded
     once, when the stored number arrives, and never while the user types. */
  const phoneQuery = useGetMyPhoneQuery();
  const setPhone = useSetMyPhoneMutation();
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneSeeded, setPhoneSeeded] = useState(false);
  useEffect(() => {
    if (phoneSeeded || phoneQuery.isPending) return;
    setPhoneInput(phoneToNational(phoneQuery.data?.phone ?? ""));
    setPhoneSeeded(true);
  }, [phoneQuery.isPending, phoneQuery.data, phoneSeeded]);
  const phoneTrimmed = phoneToE164(phoneInput);
  const phoneInvalid = phoneTrimmed !== "" && !E164_PHONE_PATTERN.test(phoneTrimmed);

  const save = async () => {
    if (nameSeeded && nameTrimmed !== (profileQuery.data?.displayName ?? "")) {
      try {
        const saved = await updateProfile.mutateAsync({ displayName: nameTrimmed || null });
        setDisplayNameInput(saved.displayName ?? "");
      } catch (err) {
        toast.error(apiErrorMessage(err, t("Could not save your name.")));
        return;
      }
    }
    const stored = phoneQuery.data?.phone ?? "";
    if (phoneTrimmed !== stored) {
      if (!phoneTrimmed) {
        // The API has no delete for the phone contact, so an empty field
        // cannot be saved; the stored number stands.
        setPhoneInput(phoneToNational(stored));
      } else if (phoneInvalid) {
        toast.error(t("Enter the number in international format, starting with +."));
        return;
      } else {
        try {
          const saved = await setPhone.mutateAsync({ phone: phoneTrimmed });
          setPhoneInput(phoneToNational(saved.phone));
        } catch (err) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          toast.error(
            status === 400
              ? t("Enter the number in international format, starting with +.")
              : (err as Error)?.message,
          );
          return;
        }
      }
    }
    toast.success(t("Your profile has been updated."));
  };

  /* "Verify by SMS" saves a changed number on its own first, so there is no
     separate save step to remember. True when the number now stored is the one typed. */
  const savePhoneForVerification = async (): Promise<boolean> => {
    if (phoneTrimmed === (phoneQuery.data?.phone ?? "")) return true;
    if (phoneInvalid || !phoneTrimmed) {
      toast.error(t("Enter a mobile number, for example 9121234567."));
      return false;
    }
    try {
      const saved = await setPhone.mutateAsync({ phone: phoneTrimmed });
      setPhoneInput(phoneToNational(saved.phone));
      return true;
    } catch {
      toast.error(t("Enter a mobile number, for example 9121234567."));
      return false;
    }
  };

  const signOutHere = async () => {
    await endServerSession();
    endSession();
    window.location.href = "/login";
  };

  /* Save does something only when a saved field differs from what is
     stored: the name, or a non-empty phone (the phone cannot be cleared). */
  const nameChanged = nameSeeded && nameTrimmed !== (profileQuery.data?.displayName ?? "");
  const phoneChanged = phoneTrimmed !== "" && phoneTrimmed !== (phoneQuery.data?.phone ?? "");
  const dirty = nameChanged || phoneChanged;

  /* The colour paints at once and is stored on the account, so it follows
     the user to every device (PUT /users/me/preferences). */
  const savePreferences = useSavePreferencesMutation();
  const chooseAccent = (id: AccentId) => {
    setAccent(id);
    savePreferences.mutate(
      { panelAccent: id },
      { onError: () => toast.error(t("Could not save the panel colour to your account.")) },
    );
  };

  return (
    <div
      data-uniform-type
      dir={isRTL ? "rtl" : "ltr"}
      className="mx-auto flex w-full max-w-[1180px] flex-col gap-4 px-4 py-6 sm:px-6"
    >
      {/* Spelled out rather than the shared Breadcrumb, which reads the
          factory's language provider and this page is not inside one. */}
      <nav className="flex items-center gap-2 text-xs text-muted-foreground">
        <button type="button" onClick={() => navigate("/Home")} className="hover:text-foreground">
          {t("Home")}
        </button>
        <ChevronRight className={cn("size-3.5", isRTL && "rotate-180")} />
        <span className="font-semibold text-primary">{t("Account settings")}</span>
      </nav>

      {fromChallenge && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5">
          <span className="flex-1 text-sm text-foreground">{t("Verify your mobile number below, then go back to the challenge for your code.")}</span>
          <Link to="/Home/challenge" className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">
            {t("Back to the challenge")}
          </Link>
        </div>
      )}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("Account settings")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Your personal profile, appearance and sign in security.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={signOutHere} className="gap-2">
            <LogOut className="size-4" />
            {t("Sign out")}
          </Button>
          <Button onClick={save} disabled={!dirty || setPhone.isPending || updateProfile.isPending} className="gap-2">
            {(setPhone.isPending || updateProfile.isPending) && <Loader2 className="size-4 animate-spin" />}
            {t("Save changes")}
          </Button>
        </div>
      </header>

      {/* Profile */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-4 p-5">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-xl font-semibold text-primary">
            {(accountName?.[0] || username?.[0] || "U").toUpperCase()}
          </div>

          <div className="min-w-[200px] flex-1">
            <div className="text-base font-bold text-foreground">{accountName}</div>
            <div className="text-xs text-muted-foreground" dir="ltr">{email}</div>
          </div>

          {/* Neutral, with only the dot in status green: in a green-accented
              panel a green card read as one more brand-coloured control. */}
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5">
            <span className="size-2 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
            <div>
              <div className="text-sm font-semibold text-foreground">
                {t("Account active")}
              </div>
            </div>
          </div>
        </div>

        <div className="h-px bg-border" />

        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field icon={UserIcon} label={t("Display name")} hint={t("Shown to the members of your workspaces.")}>
            <Input
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder={t("Your name")}
              maxLength={100}
              disabled={!nameSeeded}
            />
          </Field>
          <Field icon={Mail} label={t("Email")}>
            <Input value={email} dir="ltr" disabled className="bg-muted" />
          </Field>
          {/* The phone and its verification share one column, so the badge
              and the button sit right under the number they are about. */}
          <div className="flex flex-col gap-2">
            <Field
              icon={Phone}
              label={t("Mobile number")}
              hint={t("Your mobile number, for example 9121234567.")}
            >
              {/* +98 is fixed at the start of the number, in every language. */}
              <div dir="ltr" className="flex">
                <span className="flex items-center rounded-s-md border border-e-0 border-input bg-muted px-3 text-sm text-muted-foreground">
                  +98
                </span>
                <Input
                  id="account-phone"
                  value={phoneInput}
                  dir="ltr"
                  inputMode="tel"
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="9121234567"
                  className={cn(
                    "rounded-s-none",
                    phoneInvalid && "border-destructive",
                    phoneFlash && "animate-pulse ring-2 ring-primary ring-offset-2",
                  )}
                />
              </div>
            </Field>
            <PhoneVerification stored={phoneQuery.data} typed={phoneTrimmed} onSave={savePhoneForVerification} />
          </div>
          <PhoneSmsNote className="sm:col-span-2 lg:col-span-3" />
        </div>
      </section>

      {/* Appearance */}
      <Section icon={Palette} title={t("Appearance")}>
        <div className="flex flex-wrap items-center gap-4 border-b border-border py-3">
          <div className="min-w-[160px] flex-1">
            <div className="text-sm font-semibold text-foreground">{t("Dark mode")}</div>
            <div className="text-xs text-muted-foreground">{t("Applies to the whole panel.")}</div>
          </div>
          <Switch checked={dark} onCheckedChange={toggleDark} />
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-3.5">
          <div className="min-w-[160px] flex-1">
            <div className="text-sm font-semibold text-foreground">{t("Language")}</div>
            <div className="text-xs text-muted-foreground">{t("The panel's direction follows the language.")}</div>
          </div>
          <div className="inline-flex shrink-0 rounded-xl bg-muted p-1">
            {APP_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setAppLanguage(lang.code)}
                lang={lang.code}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  language === lang.code
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Panel colour */}
      <Section icon={Paintbrush} title={t("Panel colour")}>
        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENTS.map((option) => {
            const on = accent === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => chooseAccent(option.id)}
                className={cn(
                  "flex h-9 items-center gap-2.5 rounded-full border px-3.5 text-sm transition-colors",
                  on ? "border-primary bg-primary/5 font-semibold text-foreground" : "border-border text-muted-foreground hover:bg-muted/40",
                )}
              >
                <span className="size-3 rounded-full" style={{ background: `hsl(${accentColor(option.id)})` }} />
                {option.label}
                {on && <Check className="size-3.5 text-primary" />}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-muted-foreground">{t("Saved to your account, so it follows you to every device.")}</p>
      </Section>

      {/* Sign in and security */}
      <Section icon={Shield} title={t("Sign in and security")}>
        <AccountSecurity profile={profileQuery.data} onSignedOut={() => void signOutHere()} />

        <div className="mt-4 border-t border-border pt-4">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="flex-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("Active sessions")}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmSignOutAll(true)}
              disabled={logoutAll.isPending}
              className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
            >
              {logoutAll.isPending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
              {t("Sign out from all devices")}
            </Button>
          </div>
          {/* Each sign-in that can still refresh, from GET /auth/sessions: the
              browser it came from and when it was used. Sign-ins from before
              the gateway recorded the browser say so rather than guess. */}
          {sessionsQuery.isPending ? (
            <div className="flex justify-center rounded-xl border border-border py-8">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : sessionsQuery.isError ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border py-6 text-center">
              <span className="text-sm text-muted-foreground">{t("Could not load your sessions.")}</span>
              <Button variant="outline" size="sm" onClick={() => void sessionsQuery.refetch()}>{t("Retry")}</Button>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {(sessionsQuery.data ?? []).map((session) => {
                const agent = describeAgent(session.userAgent);
                const Icon = agent.mobile ? Smartphone : Monitor;
                const device = agent.browser && agent.os
                  ? t("{browser} on {os}").replace("{browser}", agent.browser).replace("{os}", agent.os)
                  : agent.browser || agent.os || t("Unknown browser");
                return (
                  <li key={session.sessionId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Icon className="size-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-[180px] flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                        <span dir="ltr">{device}</span>
                        {session.current && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            {t("This device")}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {t("Signed in")} {when(session.signedInAt)} · {t("Last active")} {when(session.lastActiveAt)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={revokeSession.isPending}
                      onClick={() => signOutSession(session)}
                      className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                    >
                      {t("Sign out")}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Section>

      <AlertDialog open={confirmSignOutAll} onOpenChange={setConfirmSignOutAll}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Sign out everywhere?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Anyone signed in as you, anywhere, will have to sign in again.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmSignOutAll(false);
                logoutAll.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(t("Signed out from all devices"));
                    void signOutHere();
                  },
                  onError: () => toast.error(t("Could not sign out from all devices")),
                });
              }}
            >
              {t("Sign out from all devices")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
