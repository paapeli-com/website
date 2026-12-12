import { useSyncExternalStore } from "react";
import { DEFAULT_BRAND } from "@paapeli/brand/config";

/* The one language the whole panel runs in.

   The header lives in the shell, above every feature's router, so it can't
   read a feature's LanguageProvider — and the features each used to own an
   isolated copy of this state (different localStorage keys, different
   defaults), so switching in one left the other behind. This module is the
   single source of truth: the shell menu writes it, and both feature
   providers subscribe to it for their own `t()` helpers. */

export type AppLanguage = "en" | "fa" | "ar";

export const APP_LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "fa", label: "فارسی" },
];

const STORAGE_KEY = "lang";

/* A language the reader picked on paapeli.com or the docs is kept in this
   cookie on .paapeli.com, so it holds here too; picking one here writes it
   back. apps/web/lib/language-boot.ts writes and reads the same cookie. */
const CHOICE_COOKIE = "lang-choice";

function sharedChoice(): string | null {
  const match = new RegExp(`(?:^|; )${CHOICE_COOKIE}=(en|fa|ar)(?:;|$)`).exec(document.cookie);
  return match ? match[1] : null;
}

function shareChoice(lang: AppLanguage) {
  const shared = /(^|\.)paapeli\.com$/.test(window.location.hostname) ? "; domain=.paapeli.com" : "";
  document.cookie = `${CHOICE_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax${shared}`;
}

const isLanguage = (v: unknown): v is AppLanguage => v === "en" || v === "fa" || v === "ar";

export const isRTLLanguage = (lang: AppLanguage) => lang === "fa" || lang === "ar";

/* Clocks that mean a Persian reader, and clocks in Arab League countries
   (with the aliases browsers report). The same lists and order as
   paapeli.com's apps/web/lib/language-boot.ts; keep the two in step. */
const PERSIAN_TIMEZONES = ["Asia/Tehran", "Asia/Kabul"];
const ARAB_TIMEZONES = [
  "Asia/Qatar", "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Bahrain",
  "Asia/Muscat", "Asia/Aden", "Asia/Baghdad", "Asia/Amman", "Asia/Damascus",
  "Asia/Beirut", "Asia/Gaza", "Asia/Hebron", "Africa/Cairo", "Africa/Tripoli",
  "Africa/Tunis", "Africa/Algiers", "Africa/Casablanca", "Africa/El_Aaiun",
  "Africa/Khartoum", "Africa/Nouakchott", "Africa/Djibouti",
  "Africa/Mogadishu", "Indian/Comoro",
];

/** The reader's language, guessed from their clock and browser.
 *
 *  A Tehran clock wins first: a VPN changes the IP but not the system
 *  clock, so it still finds readers in Iran whose browser is in English.
 *  Then Persian or Arabic anywhere in the browser's languages, then a
 *  clock in an Arab country, then English. Only with nothing to go on
 *  at all does it fall back to the brand's default. */
function detectLanguage(fallback: AppLanguage): AppLanguage {
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    /* No Intl: no clock to go on. */
  }
  if (PERSIAN_TIMEZONES.includes(tz)) return "fa";

  const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
  for (const tag of languages) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "fa" || base === "ar") return base;
  }

  if (ARAB_TIMEZONES.includes(tz)) return "ar";
  return tz || languages[0] ? "en" : fallback;
}

function initialLanguage(): AppLanguage {
  if (typeof window === "undefined") return DEFAULT_BRAND.defaultLang;
  // `?lang=` override (used by previews/screenshots), then the reader's own
  // choice (only the language menu writes it, here or on paapeli.com), then
  // a guess from their clock and browser.
  const q = new URLSearchParams(window.location.search).get("lang");
  if (isLanguage(q)) return q;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (isLanguage(saved)) return saved;
  const shared = sharedChoice();
  return isLanguage(shared) ? shared : detectLanguage(DEFAULT_BRAND.defaultLang);
}

let current: AppLanguage = initialLanguage();
const listeners = new Set<() => void>();

function applyToDocument(lang: AppLanguage) {
  const rtl = isRTLLanguage(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  // The factory feature's stylesheet keys a few overrides off `body.rtl`.
  document.body?.classList.toggle("rtl", rtl);
}

if (typeof window !== "undefined") applyToDocument(current);

export function getAppLanguage(): AppLanguage {
  return current;
}

export function setAppLanguage(lang: AppLanguage) {
  if (lang === current) return;
  current = lang;
  window.localStorage.setItem(STORAGE_KEY, lang);
  shareChoice(lang);
  applyToDocument(lang);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** Re-renders the caller whenever the language changes, from anywhere. */
export function useAppLanguage(): AppLanguage {
  return useSyncExternalStore(subscribe, getAppLanguage, getAppLanguage);
}

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/** Digits (and the thousands separator) in the script the language is read in. */
export function localizeDigits(lang: AppLanguage, value: string | number): string {
  const s = String(value);
  if (lang === "fa") return s.replace(/\d/g, (d) => FA_DIGITS[+d]).replace(/,/g, "٬");
  if (lang === "ar") return s.replace(/\d/g, (d) => AR_DIGITS[+d]).replace(/,/g, "٬");
  return s;
}
