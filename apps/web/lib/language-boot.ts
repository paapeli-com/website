/* ------------------------------------------------------------------ */
/* Opening the site in the reader's language.                          */
/*                                                                     */
/* Persian lives at the bare path, so a reader abroad who lands on     */
/* "/pricing" would get Persian. This script, inlined into the <head>  */
/* of Persian pages only, sends them to "/en/pricing" or "/ar/pricing" */
/* before the first paint. The order:                                  */
/*                                                                     */
/*   1. a language the reader picked in a switcher, always;            */
/*   2. a Tehran (or Kabul) clock: Persian. A VPN changes the IP, not  */
/*      the system clock, so this still finds readers in Iran;          */
/*   3. Persian or Arabic anywhere in the browser's languages;          */
/*   4. a clock in an Arab country: Arabic;                            */
/*   5. anything else: English. Persian only if there is nothing to go */
/*      on at all.                                                     */
/*                                                                     */
/* Search engines must never be redirected. Google crawls from the US  */
/* with an English browser and runs scripts, so a redirect here would  */
/* turn every Persian page into a hop to its English twin and drop it  */
/* from the index. Crawlers are skipped by user agent; they still get  */
/* the same page a reader in Iran gets, so nothing is hidden from them. */
/* Addresses that already carry /en or /ar are never touched either,   */
/* and the server never varies by visitor: every address serves one    */
/* page, and hreflang (lib/seo) tells Google how the three relate.     */
/*                                                                     */
/* The panel makes the same choice in apps/panel/src/shared/i18n/      */
/* appLanguage.ts; keep the two in step.                               */
/* ------------------------------------------------------------------ */

/** Set only when the reader picks a language in a switcher. The "lang"
 *  key is no use for this: LanguageContext writes it on every page view,
 *  so it records where the reader was, not what they chose.
 *
 *  Kept in localStorage and in a cookie on .paapeli.com, so a choice made
 *  here holds on docs.paapeli.com and panel.paapeli.com too, which read
 *  the same cookie. */
export const LANG_CHOICE_KEY = "lang-choice";

/** Records a language the reader picked themselves. */
export function rememberLanguageChoice(lang: string) {
  try {
    localStorage.setItem(LANG_CHOICE_KEY, lang);
  } catch {
    /* Storage blocked: the cookie still carries it. */
  }
  const shared = /(^|\.)paapeli\.com$/.test(location.hostname) ? "; domain=.paapeli.com" : "";
  document.cookie = `${LANG_CHOICE_KEY}=${lang}; path=/; max-age=31536000; samesite=lax${shared}`;
}

/** Clocks that mean a Persian reader. */
const PERSIAN_TIMEZONES = ["Asia/Tehran", "Asia/Kabul"];

/** Clocks in Arab League countries, with the aliases browsers report. */
const ARAB_TIMEZONES = [
  "Asia/Qatar", "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Bahrain",
  "Asia/Muscat", "Asia/Aden", "Asia/Baghdad", "Asia/Amman", "Asia/Damascus",
  "Asia/Beirut", "Asia/Gaza", "Asia/Hebron", "Africa/Cairo", "Africa/Tripoli",
  "Africa/Tunis", "Africa/Algiers", "Africa/Casablanca", "Africa/El_Aaiun",
  "Africa/Khartoum", "Africa/Nouakchott", "Africa/Djibouti",
  "Africa/Mogadishu", "Indian/Comoro",
];

/** Crawlers, link previews and audit tools: never redirected. */
const BOT_PATTERN =
  "bot|crawl|spider|slurp|google|bing|yandex|baidu|duckduck|lighthouse|headless|preview|facebookexternalhit|embedly|whatsapp|telegram";

export const LANGUAGE_BOOT_SCRIPT = `(function(){try{
var p=location.pathname;
if(/^\\/(en|ar)(\\/|$)/.test(p))return;
var n=navigator;
if(n.webdriver||/${BOT_PATTERN}/i.test(n.userAgent||""))return;
var c=/(?:^|; )${LANG_CHOICE_KEY}=(en|fa|ar)(?:;|$)/.exec(document.cookie);
var l=c?c[1]:localStorage.getItem(${JSON.stringify(LANG_CHOICE_KEY)});
if(l!=="en"&&l!=="ar"&&l!=="fa"){
var tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}
var ls=n.languages&&n.languages.length?n.languages:[n.language||""];
l="";
if(${JSON.stringify(PERSIAN_TIMEZONES)}.indexOf(tz)>=0)l="fa";
for(var i=0;!l&&i<ls.length;i++){var b=String(ls[i]).toLowerCase().split("-")[0];if(b==="fa"||b==="ar")l=b}
if(!l&&${JSON.stringify(ARAB_TIMEZONES)}.indexOf(tz)>=0)l="ar";
if(!l)l=tz||ls[0]?"en":"fa";
}
if(l==="fa")return;
location.replace("/"+l+(p==="/"?"":p)+location.search+location.hash);
}catch(e){}})();`;
