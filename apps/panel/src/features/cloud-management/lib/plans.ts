import type { Checkout, PlanOrder } from "@paapeli/api";
import { localizeDigits, useAppLanguage, type AppLanguage } from "@/shared/i18n/appLanguage";
import { currencyName } from "@/shared/lib/billingCurrency";
import { apiProblem } from "@/shared/lib/apiError";

/* What the plan pages share: the plans sold online, their words and the way
   to the payment gateway. Prices come from the server's quote, never from here. */

export const PRODUCT = "aiot";
export const PRICING_URL = "https://www.paapeli.com/pricing/aiot";
export const SALES_URL = "https://www.paapeli.com/contact?from=pricing";

/** The plans sold online, cheapest first. */
export const PAID_PLANS = ["basic", "pro"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];
export const isPaidPlan = (v: string | null): v is PaidPlan => PAID_PLANS.includes(v as PaidPlan);

const TEXT = {
  // Plans
  // The plans' names follow the price list: free is called Basic, basic Plus, pro Premium.
  plan_free: ["Basic", "پایه", "الأساسية"],
  plan_basic: ["Plus", "پلاس", "بلس"],
  plan_pro: ["Premium", "پریمیوم", "بريميوم"],
  plan_enterprise: ["Enterprise", "سازمانی", "مؤسسي"],
  about_basic: ["50 devices, 90 days of data", "۵۰ دستگاه، ۹۰ روز نگهداری داده", "٥٠ جهازًا، الاحتفاظ بالبيانات ٩٠ يومًا"],
  about_pro: ["150 devices, 1 year of data", "۱۵۰ دستگاه، ۱ سال نگهداری داده", "١٥٠ جهازًا، الاحتفاظ بالبيانات سنة واحدة"],
  planOf: ["AIoT {plan} plan", "پلن {plan} AIoT", "خطة AIoT {plan}"],
  // Checkout
  checkoutTitle: ["Confirm your purchase", "تأیید خرید", "تأكيد الشراء"],
  checkoutDesc: ["Check the plan and the amount, then activate it.", "پلن و مبلغ را بررسی کنید و آن را فعال کنید.", "راجع الخطة والمبلغ ثم فعّلها."],
  choosePlan: ["Plan", "پلن", "الخطة"],
  comparePlans: ["Compare plans", "مقایسهٔ پلن‌ها", "مقارنة الخطط"],
  workspace: ["Workspace", "فضای کاری", "مساحة العمل"],
  period: ["Period", "دورهٔ پرداخت", "فترة الدفع"],
  monthly: ["Monthly", "ماهانه", "شهري"],
  yearly: ["Yearly", "سالانه", "سنوي"],
  autoRenew: ["Renew automatically from the wallet", "تمدید خودکار از کیف پول", "التجديد التلقائي من المحفظة"],
  autoRenewDesc: ["You are reminded 3 days and 1 day before. It can be turned off at any time.", "۳ روز و ۱ روز پیش از تمدید یادآوری می‌شود. هر زمان می‌توانید آن را خاموش کنید.", "يصلك تذكير قبل ٣ أيام وقبل يوم واحد، ويمكن إيقافه في أي وقت."],
  summary: ["Summary", "خلاصهٔ پرداخت", "ملخص الدفع"],
  price: ["Plan price", "قیمت پلن", "سعر الخطة"],
  discount: ["Discount", "تخفیف", "الخصم"],
  proration: ["Remaining days of the current plan", "روزهای باقی‌ماندهٔ پلن فعلی", "الأيام المتبقية من الخطة الحالية"],
  due: ["Plan cost", "هزینهٔ پلن", "تكلفة الخطة"],
  wallet: ["Wallet balance", "موجودی کیف پول", "رصيد المحفظة"],
  shortage: ["Added to the wallet now", "شارژ کیف پول برای این خرید", "يُضاف إلى المحفظة الآن"],
  tax: ["Tax", "مالیات", "الضريبة"],
  payable: ["Online payment", "مبلغ پرداخت آنلاین", "الدفع عبر الإنترنت"],
  fromWallet: ["The wallet covers this purchase. No online payment is needed.", "موجودی کیف پول برای این خرید کافی است و به پرداخت آنلاین نیازی نیست.", "رصيد المحفظة يكفي لهذا الشراء ولا حاجة إلى دفع عبر الإنترنت."],
  nextPeriod: ["The current plan stays until {date}, then changes to this one.", "پلن فعلی تا {date} باقی می‌ماند و سپس به این پلن تغییر می‌کند.", "تبقى الخطة الحالية حتى {date} ثم تتغير إلى هذه الخطة."],
  renewsAt: ["Next renewal", "تمدید بعدی", "التجديد التالي"],
  payAndActivate: ["Pay {amount} and activate", "پرداخت {amount} و فعال‌سازی", "ادفع {amount} وفعّل"],
  activate: ["Activate from the wallet", "فعال‌سازی با کیف پول", "التفعيل من المحفظة"],
  schedule: ["Change at the next renewal", "تغییر در تمدید بعدی", "التغيير عند التجديد التالي"],
  calculating: ["Calculating the amount…", "در حال محاسبهٔ مبلغ…", "جارٍ حساب المبلغ…"],
  loading: ["Loading…", "در حال بارگذاری…", "جارٍ التحميل…"],
  gatewayNote: ["You pay on the Iran Kish gateway and return here afterwards.", "پرداخت در درگاه ایران‌کیش انجام می‌شود و پس از آن به همین‌جا برمی‌گردید.", "يتم الدفع عبر بوابة إيران كيش ثم تعود إلى هنا."],
  // Problems
  unavailable: ["Online purchase is not available yet. Contact sales to activate a plan.", "خرید آنلاین هنوز فعال نشده است. برای فعال‌سازی پلن با فروش تماس بگیرید.", "الشراء عبر الإنترنت غير متاح بعد. تواصل مع المبيعات لتفعيل الخطة."],
  noAccess: ["You do not have permission to buy a plan for this workspace. Ask its owner.", "اجازهٔ خرید پلن برای این فضای کاری را ندارید. از مالک آن درخواست کنید.", "ليس لديك إذن شراء خطة لمساحة العمل هذه. اطلب ذلك من مالكها."],
  alreadyActive: ["This plan is already active in the workspace.", "این پلن هم‌اکنون در فضای کاری فعال است.", "هذه الخطة مفعّلة بالفعل في مساحة العمل."],
  usageTooHigh: ["The current usage is above this plan's limits. Reduce it first.", "مصرف فعلی از ظرفیت این پلن بیشتر است. ابتدا آن را کاهش دهید.", "الاستخدام الحالي أعلى من حدود هذه الخطة. خفّضه أولًا."],
  quoteChanged: ["The amount has changed. Check it again.", "مبلغ تغییر کرده است. دوباره آن را بررسی کنید.", "تغيّر المبلغ. راجعه مرة أخرى."],
  walletPending: ["The wallet is being set up. Try again in a few minutes.", "کیف پول در حال آماده‌سازی است. چند دقیقهٔ دیگر دوباره تلاش کنید.", "يجري إعداد المحفظة. حاول مرة أخرى بعد دقائق."],
  failed: ["The request did not go through. Try again.", "درخواست انجام نشد. دوباره تلاش کنید.", "لم يكتمل الطلب. حاول مرة أخرى."],
  retry: ["Try again", "تلاش دوباره", "إعادة المحاولة"],
  contactSales: ["Contact sales", "تماس با فروش", "تواصل مع المبيعات"],
  chooseWorkspace: ["Create or select a workspace first.", "ابتدا یک فضای کاری بسازید یا انتخاب کنید.", "أنشئ مساحة عمل أو اخترها أولًا."],
  // Result
  resultTitle: ["Order status", "وضعیت خرید", "حالة الطلب"],
  st_awaiting_payment: ["Waiting for the payment", "در انتظار پرداخت", "بانتظار الدفع"],
  st_processing: ["Payment received, activating the plan", "پرداخت انجام شد، پلن در حال فعال‌سازی است", "تم استلام الدفع ويجري تفعيل الخطة"],
  st_active: ["Your plan is active", "پلن شما فعال شد", "تم تفعيل خطتك"],
  st_scheduled: ["The change is scheduled", "تغییر پلن ثبت شد", "تمت جدولة التغيير"],
  st_failed: ["The payment failed", "پرداخت ناموفق بود", "فشل الدفع"],
  st_expired: ["The payment time has passed", "مهلت پرداخت به پایان رسید", "انتهت مهلة الدفع"],
  unchanged: ["Your plan has not changed. You can try again.", "پلن شما تغییری نکرده است و می‌توانید دوباره تلاش کنید.", "لم تتغير خطتك ويمكنك المحاولة مرة أخرى."],
  addDevice: ["Add a device", "افزودن دستگاه", "إضافة جهاز"],
  viewInvoice: ["View invoice", "مشاهدهٔ فاکتور", "عرض الفاتورة"],
  viewSubscription: ["View subscriptions", "مشاهدهٔ اشتراک‌ها", "عرض الاشتراكات"],
  checkAgain: ["Check status", "بررسی وضعیت", "تحقق من الحالة"],
  // Subscriptions
  plans: ["Plans", "پلن‌ها", "الخطط"],
  choose: ["Choose a plan", "انتخاب پلن", "اختيار خطة"],
  change: ["Change plan", "تغییر پلن", "تغيير الخطة"],
  noPlan: ["No plan yet", "هنوز پلنی فعال نیست", "لا توجد خطة بعد"],
  plansUnavailable: ["Plan information is not available yet.", "اطلاعات پلن هنوز در دسترس نیست.", "معلومات الخطة غير متاحة بعد."],
  sub_active: ["Active", "فعال", "نشطة"],
  sub_read_only: ["Read only, renewal is due", "فقط خواندنی، نیازمند تمدید", "للقراءة فقط، بانتظار التجديد"],
  sub_suspended: ["Suspended", "متوقف‌شده", "موقوفة"],
  scheduled: ["Changes to {plan} on {date}", "در تاریخ {date} به پلن {plan} تغییر می‌کند", "تتغير إلى خطة {plan} في {date}"],
  keepPlan: ["Keep the current plan", "ادامهٔ پلن فعلی", "الإبقاء على الخطة الحالية"],
  noEnd: ["No end date", "بدون تاریخ پایان", "بلا تاريخ انتهاء"],
  unlimited: ["unlimited", "نامحدود", "غير محدود"],
  use_devices: ["Devices", "دستگاه‌ها", "الأجهزة"],
  use_dashboards: ["Dashboards", "داشبوردها", "لوحات المعلومات"],
  use_members: ["Members", "اعضا", "الأعضاء"],
  use_alertRules: ["Alert rules", "قوانین هشدار", "قواعد التنبيه"],
  use_messages: ["Messages this month", "پیام‌های این ماه", "رسائل هذا الشهر"],
  saved: ["Saved", "ذخیره شد", "تم الحفظ"],
} as const;

export type PlanTextKey = keyof typeof TEXT;
const INDEX: Record<AppLanguage, 0 | 1 | 2> = { en: 0, fa: 1, ar: 2 };

export function usePlanText() {
  const lang = useAppLanguage();
  const tr = (key: PlanTextKey, params: Record<string, string> = {}) =>
    Object.entries(params).reduce<string>((s, [k, v]) => s.replace(`{${k}}`, v), TEXT[key][INDEX[lang]]);
  const known = (key: string) => (key in TEXT ? tr(key as PlanTextKey) : null);
  return {
    tr,
    planName: (plan: string) => known(`plan_${plan}`) ?? plan,
    usageName: (key: string) => known(`use_${key}`) ?? key,
    count: (n: number) => localizeDigits(lang, n.toLocaleString("en-US")),
    money: (rials: number) => `${localizeDigits(lang, Math.round(rials / 10).toLocaleString("en-US"))} ${currencyName("TOMAN", lang)}`,
  };
}

/** What a refused plan request means to the reader. */
export function planProblem(error: unknown): { key: PlanTextKey; retry: boolean; sales: boolean } {
  const { status, code } = apiProblem(error);
  if (code === "PLAN_ALREADY_ACTIVE") return { key: "alreadyActive", retry: false, sales: false };
  if (code === "PLAN_USAGE_TOO_HIGH") return { key: "usageTooHigh", retry: false, sales: false };
  if (code === "QUOTE_CHANGED") return { key: "quoteChanged", retry: true, sales: false };
  if (code === "WALLET_PROVISIONING_PENDING") return { key: "walletPending", retry: true, sales: false };
  if (status === 403) return { key: "noAccess", retry: false, sales: false };
  // Not served yet: the path is unknown to the gateway.
  if (status === 404 || status === 405 || status === 501) return { key: "unavailable", retry: false, sales: true };
  return { key: "failed", retry: true, sales: false };
}

export const isPending = (status: PlanOrder["status"]) => status === "awaiting_payment" || status === "processing";

const GATEWAY = "https://ikc.shaparak.ir/iuiv3/IPG/Index/";

/** Hands the browser to the payment gateway. Only to Iran Kish (or, in local
 *  development, to the test provider on this machine), whatever the answer says. */
export function goToGateway(checkout: Checkout) {
  const target = new URL(checkout.action);
  const local = import.meta.env.DEV && ["127.0.0.1", "[::1]", "localhost"].includes(target.hostname);
  if (target.href !== GATEWAY && !local) throw new Error("Unexpected payment provider");
  const form = document.createElement("form");
  form.method = "post";
  form.action = target.href;
  const token = document.createElement("input");
  token.type = "hidden";
  token.name = "tokenIdentity";
  token.value = checkout.tokenIdentity;
  form.append(token);
  document.body.append(form);
  form.submit();
}
