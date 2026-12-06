/* What the panel says when the server refuses for lack of access, or when an
 * item cannot be found from where the person is looking.
 *
 * The gateway answers a device of another workspace with 404 on purpose, so
 * it does not reveal that the device exists. The panel therefore cannot tell
 * "deleted" from "not yours", and says both, with what to try. A 403 is a
 * clear refusal: the person is in the workspace but their role does not
 * allow this.
 *
 * Read in the language the page is shown in (the <html lang> the panel sets),
 * so helpers without a language context, such as apiErrorMessage, use it too. */

type Lang = "en" | "fa" | "ar";

export const pageLang = (): Lang => {
  const l = typeof document === "undefined" ? "en" : document.documentElement.lang;
  return l === "fa" || l === "ar" ? l : "en";
};

const TEXT = {
  forbidden: {
    en: "You don't have permission to do this. Ask an admin of the workspace to change your access.",
    fa: "شما دسترسی لازم برای این کار را ندارید. از مدیر فضای کاری بخواهید دسترسی شما را تغییر دهد.",
    ar: "ليست لديك الصلاحية للقيام بذلك. اطلب من مسؤول مساحة العمل تغيير صلاحياتك.",
  },
  forbiddenTitle: {
    en: "You don't have access",
    fa: "شما دسترسی ندارید",
    ar: "ليست لديك صلاحية الوصول",
  },
  forbiddenItem: {
    en: "Your role in this workspace does not allow you to open this. Ask an admin of the workspace to change your access.",
    fa: "نقش شما در این فضای کاری اجازهٔ باز کردن این مورد را نمی‌دهد. از مدیر فضای کاری بخواهید دسترسی شما را تغییر دهد.",
    ar: "لا يسمح دورك في مساحة العمل هذه بفتح هذا العنصر. اطلب من مسؤول مساحة العمل تغيير صلاحياتك.",
  },
  missingTitle: {
    en: "Not found, or you don't have access",
    fa: "پیدا نشد یا به آن دسترسی ندارید",
    ar: "غير موجود، أو ليست لديك صلاحية الوصول",
  },
  missingItem: {
    en: "It may have been deleted, or it belongs to a workspace you are not a member of. If someone sent you this link, check that the right workspace is selected at the top, or ask them to add you to their workspace.",
    fa: "ممکن است حذف شده باشد یا متعلق به فضای کاری‌ای باشد که شما عضو آن نیستید. اگر کسی این لینک را برایتان فرستاده، بررسی کنید فضای کاری درست در بالای صفحه انتخاب شده باشد یا از او بخواهید شما را به فضای کاری‌اش اضافه کند.",
    ar: "ربما حُذف، أو أنه يتبع مساحة عمل لست عضوًا فيها. إذا أرسل لك أحدهم هذا الرابط، فتأكد من اختيار مساحة العمل الصحيحة في الأعلى، أو اطلب منه إضافتك إلى مساحة عمله.",
  },
} satisfies Record<string, Record<Lang, string>>;

export const accessText = (key: keyof typeof TEXT, lang: Lang = pageLang()) => TEXT[key][lang];

/** The HTTP status of a failed request, if it got that far. */
export const httpStatus = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } } | null)?.response?.status;
