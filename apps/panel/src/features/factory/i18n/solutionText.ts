import { getAppLanguage } from "@/shared/i18n/appLanguage";
import type { Language } from "@/features/factory/i18n/translations";
import type { FactorySolution } from "@/features/factory/lib/product";

/* Where a solution words the same page differently. Smart Greenhouse uses
   Smart Factory's pages (see lib/product.ts), and most of their copy fits both:
   devices, gateways, alarms and work orders are the same things in a
   greenhouse. Where a grower would call something else by another name, the
   word is replaced here, for that solution only; every other key falls through
   to translations.ts unchanged. */
const TEXT: Partial<Record<FactorySolution, Record<Language, Record<string, string>>>> = {
  SmartGreenhouse: {
    en: {
      locations: "Greenhouses",
      allLocations: "All greenhouses",
      searchLocation: "Search greenhouses and zones",
      noLocationTree: "No greenhouses yet",
    },
    fa: {
      locations: "گلخانه‌ها",
      allLocations: "همه گلخانه‌ها",
      searchLocation: "جستجوی گلخانه و بخش",
      noLocationTree: "هنوز گلخانه‌ای ثبت نشده است",
    },
    ar: {
      locations: "الدفيئات",
      allLocations: "جميع الدفيئات",
      searchLocation: "بحث في الدفيئات والمناطق",
      noLocationTree: "لا توجد دفيئات بعد",
    },
  },
};

/** The solution's own wording for a key, or undefined to use the shared one. */
export const solutionText = (solution: FactorySolution, language: Language, key: string): string | undefined =>
  TEXT[solution]?.[language]?.[key];

/* The location tree's levels as the server names them, in each language. The
   server keeps one English label per asset type; these are the greenhouse's
   (see the gateway's V59 migration) and Smart Infrastructure's. A type not
   listed here keeps the server's label. */
const ASSET_TYPES: Record<string, Record<Language, string>> = {
  GREENHOUSE: { en: "Greenhouse", fa: "گلخانه", ar: "دفيئة" },
  ZONE: { en: "Zone", fa: "بخش", ar: "منطقة" },
  BED: { en: "Growing bed", fa: "بستر کشت", ar: "حوض زراعي" },
  LOCATION: { en: "Location", fa: "مکان", ar: "موقع" },
  UNIT: { en: "Unit", fa: "واحد", ar: "وحدة" },
  AREA: { en: "Unit", fa: "واحد", ar: "وحدة" },
  ASSET: { en: "Asset", fa: "دارایی", ar: "أصل" },
};

export const assetTypeLabel = (assetType: string, serverLabel: string, language: Language): string =>
  (ASSET_TYPES[assetType.toUpperCase()] ?? ASSET_TYPES[serverLabel.trim().toUpperCase()])?.[language] ?? serverLabel;

/* Alarm rules the platform keeps itself go by a fixed English name, so it can
   find them again; a reader sees it in their language. */
const MANAGED_RULE_NAMES: Record<string, Partial<Record<Language, string>>> = {
  "Crop targets": { fa: "اهداف محصول", ar: "أهداف المحصول" },
};

export const alarmRuleName = (name: string, language: Language = getAppLanguage() as Language): string =>
  MANAGED_RULE_NAMES[name]?.[language] ?? name;
