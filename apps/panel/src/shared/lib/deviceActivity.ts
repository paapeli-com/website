import type { DeviceActivityResponse } from "@paapeli/api";

/* A device's activity feed arrives with an English description. What happened
   is in its type, so the panel says it in the reader's own language; only what
   a description adds, an alarm's name, is taken from it. */

type Lang = "en" | "fa" | "ar";
type Words = Record<Lang, string>;

const TEXT: Record<string, Words> = {
  DEVICE_REGISTERED: { en: "Device registered", fa: "دستگاه ثبت شد", ar: "تم تسجيل الجهاز" },
  DEVICE_UPDATED: { en: "Device updated", fa: "اطلاعات دستگاه به‌روزرسانی شد", ar: "تم تحديث بيانات الجهاز" },
  DEVICE_ASSIGNED: { en: "Device assigned", fa: "دستگاه واگذار شد", ar: "تم إسناد الجهاز" },
  DEVICE_UNASSIGNED: { en: "Device unassigned", fa: "واگذاری دستگاه لغو شد", ar: "أُلغي إسناد الجهاز" },
  DEVICE_DELETED: { en: "Device deleted", fa: "دستگاه حذف شد", ar: "تم حذف الجهاز" },
  DEVICE_ACTIVATED: { en: "Device came online", fa: "دستگاه آنلاین شد", ar: "أصبح الجهاز متصلاً" },
  DEVICE_INACTIVATED: { en: "Device went offline", fa: "دستگاه آفلاین شد", ar: "انقطع اتصال الجهاز" },
  COMMAND_SENT: { en: "Command sent", fa: "فرمان ارسال شد", ar: "تم إرسال الأمر" },
  COMMAND_SUCCEEDED: { en: "Command succeeded", fa: "فرمان با موفقیت اجرا شد", ar: "نُفّذ الأمر بنجاح" },
  COMMAND_FAILED: { en: "Command failed", fa: "اجرای فرمان ناموفق بود", ar: "تعذّر تنفيذ الأمر" },
  ALARM_TRIGGERED: { en: "Alarm raised", fa: "هشدار فعال شد", ar: "صدر إنذار" },
  ALARM_ACKNOWLEDGED: { en: "Alarm acknowledged", fa: "دریافت هشدار تأیید شد", ar: "تم تأكيد استلام الإنذار" },
  ALARM_CLEARED: { en: "Alarm cleared", fa: "هشدار رفع شد", ar: "تم حل الإنذار" },
  ALARM_DELETED: { en: "Alarm deleted", fa: "هشدار حذف شد", ar: "تم حذف الإنذار" },
  FIRMWARE_UPDATE_STARTED: { en: "Firmware update started", fa: "به‌روزرسانی میان‌افزار آغاز شد", ar: "بدأ تحديث البرنامج الثابت" },
  FIRMWARE_UPDATED: { en: "Firmware updated", fa: "میان‌افزار به‌روزرسانی شد", ar: "تم تحديث البرنامج الثابت" },
  FIRMWARE_UPDATE_FAILED: { en: "Firmware update failed", fa: "به‌روزرسانی میان‌افزار ناموفق بود", ar: "فشل تحديث البرنامج الثابت" },
};

const ALARM_NAMED: Words = { en: "Alarm “{name}” raised", fa: "هشدار «{name}» فعال شد", ar: "صدر الإنذار «{name}»" };

const ACTOR: Record<string, Words> = {
  USER: { en: "User", fa: "کاربر", ar: "مستخدم" },
  DEVICE: { en: "Device", fa: "دستگاه", ar: "الجهاز" },
  SYSTEM: { en: "System", fa: "سامانه", ar: "النظام" },
};

const inLang = (words: Words, language: string) => words[language as Lang] ?? words.en;

export const activityText = (a: DeviceActivityResponse, language: string): string => {
  const name = a.type === "ALARM_TRIGGERED" ? /^(.+) alarm triggered$/.exec(a.description ?? "")?.[1] : undefined;
  if (name) return inLang(ALARM_NAMED, language).replace("{name}", () => name);
  const words = TEXT[a.type];
  return words ? inLang(words, language) : a.description || a.type.replace(/_/g, " ").toLowerCase();
};

/** Who did it. The rule engine keeps its English product name in every language. */
export const activityActor = (a: DeviceActivityResponse, language: string): string => {
  if (a.actorType === "RULE_ENGINE") return "Paapeli Rule Engine";
  const words = ACTOR[a.actorType];
  return a.actorName || (words ? inLang(words, language) : a.actorType);
};
