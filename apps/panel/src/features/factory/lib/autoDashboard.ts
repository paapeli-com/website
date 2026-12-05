import type { DashboardResponse } from "@paapeli/api";

/* "Devices overview": the dashboard Paapeli builds by itself from each new
   device's first data (origin AUTO). The gateway stores its name and
   description in English; while they are unchanged the panel says them in
   the reader's language. */

type Lang = "en" | "fa" | "ar";

const STORED_NAME = "Devices overview";
const STORED_DESCRIPTION = "Made by Paapeli from the data your devices send.";

const NAME: Record<Lang, string> = { en: "Devices overview", fa: "نمای کلی دستگاه‌ها", ar: "نظرة عامة على الأجهزة" };
const DESCRIPTION: Record<Lang, string> = {
  en: "Made by Paapeli from the data your devices send.",
  fa: "پاپلی این داشبورد را از داده‌های دستگاه‌های شما ساخته است.",
  ar: "أنشأتها Paapeli من البيانات التي ترسلها أجهزتك.",
};
export const AUTO_BADGE: Record<Lang, string> = { en: "Built for you", fa: "ساخت خودکار", ar: "مُنشأة تلقائيًا" };
export const NEW_BADGE: Record<Lang, string> = { en: "New", fa: "جدید", ar: "جديد" };
export const VIEW_ON_DASHBOARD: Record<Lang, string> = {
  en: "View on dashboard", fa: "مشاهده در داشبورد", ar: "عرض في لوحة التحكم",
};
export const FIRST_DATA_NOTE: Record<Lang, string> = {
  en: "As soon as its first data arrives, its charts appear on the Devices overview dashboard.",
  fa: "به محض رسیدن اولین داده، نمودارهای این دستگاه در داشبورد «نمای کلی دستگاه‌ها» ساخته می‌شود.",
  ar: "بمجرد وصول أول بيانات، تظهر مخططاته في لوحة «نظرة عامة على الأجهزة».",
};

const lang = (l: string): Lang => (l === "fa" || l === "ar" ? l : "en");

export const isAutoDashboard = (d: Pick<DashboardResponse, "origin"> | undefined | null) => d?.origin === "AUTO";

export const dashboardName = (d: Pick<DashboardResponse, "name" | "origin">, language: string) =>
  isAutoDashboard(d) && d.name === STORED_NAME ? NAME[lang(language)] : d.name;

export const dashboardDescriptionText = (d: Pick<DashboardResponse, "description" | "origin">, language: string) =>
  isAutoDashboard(d) && d.description === STORED_DESCRIPTION ? DESCRIPTION[lang(language)] : d.description ?? undefined;

/** Whether the overview has charts for this device. */
export const showsDevice = (d: Pick<DashboardResponse, "definition">, deviceId: string) =>
  Object.values(d.definition?.dataSources ?? {}).some(
    (s) => (s as { type?: string; deviceId?: string }).type === "device" && (s as { deviceId?: string }).deviceId === deviceId,
  );

/* Which overviews this browser has opened, for the "New" badge. A convenience
   only: without storage the badge simply shows. */
const SEEN_KEY = "paapeli.autoDashboards.seen";
const readSeen = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
  } catch {
    return [];
  }
};
export const autoDashboardSeen = (id: string) => readSeen().includes(id);
export const markAutoDashboardSeen = (id: string) => {
  try {
    const seen = readSeen();
    if (!seen.includes(id)) localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, id].slice(-20)));
  } catch {
    /* the badge stays; nothing else depends on it */
  }
};
