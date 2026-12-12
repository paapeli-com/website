/* ------------------------------------------------------------------ */
/* AIoT pricing copy, one block per locale. The general pricing page   */
/* (/pricing) has its own copy in lib/pricing-hub.ts.                  */
/*                                                                    */
/* The page template lives in app/[lang]/pricing/aiot/page.tsx and reads */
/* PRICING_COPY[language], the same way the feature and industry       */
/* landings read their configs. Prices are not converted at runtime:   */
/* each market is priced in its own currency, so the number and the    */
/* currency word are written together per locale.                     */
/*                                                                    */
/* Persian and Arabic copy is written in its own numerals, except      */
/* `price`: CountUp animates it and puts it in the reader's numerals.  */
/* ------------------------------------------------------------------ */

export type PricingTabKey = "subscription" | "onpremise";

export type PlanKey = "free" | "growth" | "professional" | "enterprise";

export type Plan = {
  key: PlanKey;
  name: string;
  badge?: string;
  /** The figure alone, in Latin digits with "٬" between thousands, or a word. */
  price: string;
  /** Currency word set after the figure ("تومان"); "$" stays in the price. */
  currency?: string;
  /** "per month"; left out where there is no figure. */
  period?: string;
  description: string;
  cta: {
    label: string;
    primary?: boolean;
    /** "panel" opens the dashboard, "contact" the sales form. */
    action: "panel" | "contact";
  };
  /** Opens the panel's checkout on this plan. Set where the plan can be paid for
      online: in Toman, through Iran Kish. */
  checkout?: "basic" | "pro";
  /** The two capacities the card itself names. */
  highlights: [string, string];
};

/** One line of the comparison table; null is "not included". */
export type CompareRow = { label: string; values: Record<PlanKey, string | null> };

/** Named rather than imported, so this file stays plain data. */
export type PanelIcon = "shield" | "server" | "wrench";

/** What the on-premise tab shows in place of the plan cards. */
export type TabPanel = {
  heading: string;
  lead: string;
  cards: { icon: PanelIcon; title: string; description: string }[];
  note: { heading: string; items: string[]; cta: string };
};

export type PricingCopy = {
  breadcrumb: { all: string; current: string };
  hero: { title: string; subtitle: string };
  tabs: Record<PricingTabKey, string>;
  plansHeading: string;
  plans: Plan[];
  compare: { heading: string; hint: string; feature: string; notIncluded: string; rows: CompareRow[] };
  /** The dark band that leads from the plans to the on-premise tab. */
  band: { heading: string; body: string; cta: string };
  panels: { onpremise: TabPanel };
  faq: { heading: string; items: { question: string; answer: string }[] };
};

export const PRICING_COPY: Record<string, PricingCopy> = {
  en: {
    breadcrumb: { all: "Pricing", current: "AIoT" },
    hero: { title: "AIoT platform pricing", subtitle: "Choose the cloud plan that fits you, or ask for an estimate for an on-premise deployment." },
    tabs: { subscription: "Cloud subscription", onpremise: "On-premise" },
    plansHeading: "Cloud subscription plans",
    plans: [
      {
        key: "free",
        name: "Basic",
        price: "$0",
        period: "per month",
        description: "For personal projects and evaluation",
        cta: { label: "Start for free", action: "panel" },
        highlights: ["5 connected devices", "7 days of data retention"],
      },
      {
        key: "growth",
        name: "Plus",
        badge: "Most popular",
        price: "$20",
        period: "per month",
        description: "For small teams getting started with AIoT",
        cta: { label: "Choose Plus", primary: true, action: "panel" },
        highlights: ["50 connected devices", "90 days of data retention"],
      },
      {
        key: "professional",
        name: "Premium",
        price: "$100",
        period: "per month",
        description: "For strategic scaling industrial operations",
        cta: { label: "Choose Premium", action: "panel" },
        highlights: ["150 connected devices", "1 year of data retention"],
      },
      {
        key: "enterprise",
        name: "Enterprise",
        price: "Custom",
        description: "For large-scale, mission-critical deployments",
        cta: { label: "Contact sales", action: "contact" },
        highlights: ["Unlimited devices", "Custom retention"],
      },
    ],
    compare: {
      heading: "Compare plans",
      hint: "Swipe the table sideways to see the other plans.",
      feature: "Features and capacity",
      notIncluded: "Not included",
      rows: [
        { label: "Connected devices", values: { free: "5", growth: "50", professional: "150", enterprise: "Unlimited" } },
        { label: "Data retention", values: { free: "7 days", growth: "90 days", professional: "1 year", enterprise: "Custom" } },
        { label: "Dashboards", values: { free: "2", growth: "10", professional: "Unlimited", enterprise: "Unlimited" } },
        { label: "Team members", values: { free: "5", growth: "10", professional: "25", enterprise: "Unlimited" } },
        { label: "Alert rules", values: { free: "5", growth: "50", professional: "Unlimited", enterprise: "Unlimited" } },
        { label: "Incoming device messages", values: { free: "100,000", growth: "2,000,000", professional: "25,000,000", enterprise: "Custom" } },
        { label: "SMS alerts", values: { free: null, growth: "Included", professional: "Included", enterprise: "Included" } },
        { label: "Work orders", values: { free: null, growth: "Included", professional: "Included", enterprise: "Included" } },
        { label: "OTA updates", values: { free: null, growth: "Available", professional: "Available", enterprise: "Available" } },
        { label: "AI modules", values: { free: null, growth: "Basic", professional: "Advanced", enterprise: "Advanced" } },
      ],
    },
    band: { heading: "On your own infrastructure", body: "Run the AIoT platform on your organisation's own servers or network.", cta: "See the on-premise option" },
    panels: {
      onpremise: {
        heading: "Paapeli inside your own infrastructure",
        lead:
          "On-premise means the whole platform runs on your servers, in your data centre or on your plant network, instead of on our cloud. The panel, the dashboards, the alerting and the AI services are identical. What changes is that the data never leaves your organisation. Private cloud and hybrid architectures work the same way.",
        cards: [
          {
            icon: "shield",
            title: "For organisations whose data cannot leave",
            description:
              "Where regulation, a security policy or a client contract requires operational data to stay inside the organisation, this is the model that satisfies it. Nothing is sent to us.",
          },
          {
            icon: "server",
            title: "Your hardware, your network",
            description:
              "We install onto servers you control, inside your own network segment, and it keeps working on a network with no route to the internet.",
          },
          {
            icon: "wrench",
            title: "We carry out the deployment",
            description:
              "Our team sizes the servers together with yours, installs the platform, migrates the device profiles and dashboards you already have, and stays on for updates and support.",
          },
        ],
        note: {
          heading: "What a deployment includes",
          items: [
            "Sizing and architecture worked out with your infrastructure team",
            "Installation, and migration of any dashboards and device profiles you already have",
            "The same platform and the same panel as the cloud, with no capability held back",
            "Training for your operators and administrators",
            "An update and support agreement for the life of the deployment",
          ],
          cta: "Contact us about an on-premise deployment",
        },
      },
    },
    faq: {
      heading: "Pricing FAQs",
      items: [
        {
          question: "Which plan is right for my organization?",
          answer:
            "Basic is free and ideal for evaluation, Plus fits small teams starting with AIoT, and Premium supports scaling industrial operations. For mission-critical deployments, talk to us about Enterprise.",
        },
        {
          question: "Can I upgrade my plan as my deployment grows?",
          answer:
            "Yes. You can upgrade at any time and your devices, dashboards, and data carry over seamlessly. Changes take effect immediately and billing is prorated.",
        },
        {
          question: "Do you offer on-premise deployment?",
          answer:
            "Yes. Enterprise customers can deploy Paapeli on-premise, in private cloud environments, or in a hybrid architecture.",
        },
        {
          question: "What happens if I exceed my device limit?",
          answer:
            "Your devices keep running. We will notify you when you approach your limit so you can upgrade to a plan that fits your deployment.",
        },
        {
          question: "Do you offer a free trial?",
          answer:
            "Yes. The free Basic plan lets you evaluate Paapeli with up to 5 connected devices, no credit card required.",
        },
      ],
    },
  },

  fa: {
    breadcrumb: { all: "تعرفه‌ها", current: "AIoT" },
    hero: { title: "تعرفهٔ پلتفرم AIoT", subtitle: "پلن ابری مناسب نیازتان را انتخاب کنید یا برای استقرار داخلی برآورد بگیرید." },
    tabs: { subscription: "اشتراک ابری", onpremise: "استقرار روی زیرساخت شما" },
    plansHeading: "پلن‌های اشتراک ابری",
    plans: [
      {
        key: "free",
        name: "پایه",
        price: "0",
        currency: "تومان",
        period: "در ماه",
        description: "ارزیابی اولیه و پروژه‌های کوچک",
        cta: { label: "شروع رایگان", action: "panel" },
        highlights: ["۵ دستگاه متصل", "۷ روز نگهداری داده"],
      },
      {
        key: "growth",
        name: "پلاس",
        badge: "محبوب‌ترین",
        price: "1٬980٬000",
        currency: "تومان",
        period: "در ماه",
        description: "برای تیم‌هایی که با AIoT شروع می‌کنند",
        cta: { label: "انتخاب پلاس", primary: true, action: "panel" },
        checkout: "basic",
        highlights: ["۵۰ دستگاه متصل", "۹۰ روز نگهداری داده"],
      },
      {
        key: "professional",
        name: "پریمیوم",
        price: "4٬980٬000",
        currency: "تومان",
        period: "در ماه",
        description: "برای گسترش عملیات صنعتی",
        cta: { label: "انتخاب پریمیوم", action: "panel" },
        checkout: "pro",
        highlights: ["۱۵۰ دستگاه متصل", "۱ سال نگهداری داده"],
      },
      {
        key: "enterprise",
        name: "سازمانی",
        price: "توافقی",
        description: "برای استقرارهای ابری بزرگ‌مقیاس",
        cta: { label: "تماس با فروش", action: "contact" },
        highlights: ["دستگاه نامحدود", "نگهداری سفارشی"],
      },
    ],
    compare: {
      heading: "مقایسهٔ پلن‌ها",
      hint: "برای دیدن سایر پلن‌ها، جدول را به چپ بکشید.",
      feature: "امکانات و ظرفیت‌ها",
      notIncluded: "ندارد",
      rows: [
        { label: "دستگاه متصل", values: { free: "۵", growth: "۵۰", professional: "۱۵۰", enterprise: "نامحدود" } },
        { label: "نگهداری داده", values: { free: "۷ روز", growth: "۹۰ روز", professional: "۱ سال", enterprise: "سفارشی" } },
        { label: "داشبورد", values: { free: "۲", growth: "۱۰", professional: "نامحدود", enterprise: "نامحدود" } },
        { label: "اعضای تیم", values: { free: "۵", growth: "۱۰", professional: "۲۵", enterprise: "نامحدود" } },
        { label: "قواعد هشدار", values: { free: "۵", growth: "۵۰", professional: "نامحدود", enterprise: "نامحدود" } },
        { label: "پیام دریافتی دستگاه", values: { free: "۱۰۰٬۰۰۰", growth: "۲٬۰۰۰٬۰۰۰", professional: "۲۵٬۰۰۰٬۰۰۰", enterprise: "سفارشی" } },
        { label: "هشدار پیامکی", values: { free: null, growth: "دارد", professional: "دارد", enterprise: "دارد" } },
        { label: "دستور کار", values: { free: null, growth: "دارد", professional: "دارد", enterprise: "دارد" } },
        { label: "به‌روزرسانی OTA", values: { free: null, growth: "فعال", professional: "فعال", enterprise: "فعال" } },
        { label: "ماژول‌های هوش مصنوعی", values: { free: null, growth: "پایه", professional: "پیشرفته", enterprise: "پیشرفته" } },
      ],
    },
    band: { heading: "استقرار روی زیرساخت شما", body: "پلتفرم AIoT را روی سرورها یا شبکهٔ سازمان خود اجرا کنید.", cta: "مشاهدهٔ گزینهٔ استقرار" },
    panels: {
      onpremise: {
        heading: "پاپلی روی زیرساخت خودتان",
        lead:
          "استقرار داخلی یعنی کل پلتفرم روی سرورهای شما، در مرکز دادهٔ خودتان یا داخل شبکهٔ کارخانه اجرا می‌شود، نه روی ابر ما. پنل، داشبوردها، هشدارها و سرویس‌های هوش مصنوعی دقیقاً همان است. آنچه تغییر می‌کند این است که داده هرگز از سازمان شما خارج نمی‌شود. استقرار روی ابر خصوصی و معماری ترکیبی هم به همین شکل ممکن است.",
        cards: [
          {
            icon: "shield",
            title: "برای سازمان‌هایی که داده‌شان نباید بیرون برود",
            description:
              "هرجا مقررات، سیاست امنیتی یا قرارداد با کارفرما حکم می‌کند دادهٔ عملیاتی داخل سازمان بماند، این همان مدلی است که آن الزام را برآورده می‌کند. هیچ داده‌ای برای ما ارسال نمی‌شود.",
          },
          {
            icon: "server",
            title: "سخت‌افزار شما، شبکهٔ شما",
            description:
              "پلتفرم را روی سرورهایی که در اختیار خودتان است و داخل سگمنت شبکهٔ خودتان نصب می‌کنیم، و در شبکه‌ای که مسیری به اینترنت ندارد هم به کار خود ادامه می‌دهد.",
          },
          {
            icon: "wrench",
            title: "استقرار را ما انجام می‌دهیم",
            description:
              "تیم ما همراه با تیم شما ظرفیت سرورها را برآورد می‌کند، پلتفرم را نصب می‌کند، پروفایل دستگاه‌ها و داشبوردهای موجود را منتقل می‌کند و برای به‌روزرسانی و پشتیبانی در کنارتان می‌ماند.",
          },
        ],
        note: {
          heading: "یک استقرار داخلی شامل چیست",
          items: [
            "برآورد ظرفیت و طراحی معماری، همراه با تیم زیرساخت شما",
            "نصب، و انتقال داشبوردها و پروفایل دستگاه‌هایی که از پیش دارید",
            "همان پلتفرم و همان پنل نسخهٔ ابری، بدون کم‌شدن هیچ قابلیتی",
            "آموزش برای اپراتورها و مدیران سامانه",
            "قرارداد به‌روزرسانی و پشتیبانی در تمام دورهٔ بهره‌برداری",
          ],
          cta: "برای استقرار داخلی با ما تماس بگیرید",
        },
      },
    },
    faq: {
      heading: "پرسش‌های متداول دربارهٔ تعرفه‌ها",
      items: [
        {
          question: "کدام پلن برای سازمان من مناسب است؟",
          answer:
            "پلن پایه رایگان است و برای ارزیابی مناسب است، پلاس برای تیم‌های کوچکی که تازه با AIoT شروع می‌کنند و پریمیوم برای گسترش عملیات صنعتی. برای استقرارهای حیاتی دربارهٔ پلن سازمانی با ما صحبت کنید.",
        },
        {
          question: "با بزرگ‌تر شدن استقرار می‌توانم پلن را ارتقا دهم؟",
          answer:
            "بله. هر زمان می‌توانید ارتقا دهید و دستگاه‌ها، داشبوردها و داده‌های شما بدون وقفه منتقل می‌شوند. تغییر بی‌درنگ اعمال می‌شود و صورت‌حساب به‌نسبت روزهای باقی‌مانده محاسبه می‌شود.",
        },
        {
          question: "امکان استقرار روی زیرساخت خودمان وجود دارد؟",
          answer:
            "بله. مشتریان سازمانی می‌توانند پاپلی را روی زیرساخت خود، در ابر خصوصی یا در معماری ترکیبی مستقر کنند.",
        },
        {
          question: "اگر از سقف دستگاه‌ها عبور کنم چه می‌شود؟",
          answer:
            "دستگاه‌های شما به کار خود ادامه می‌دهند. پیش از رسیدن به سقف به شما اطلاع می‌دهیم تا به پلنی متناسب با استقرارتان ارتقا دهید.",
        },
        {
          question: "دورهٔ آزمایشی رایگان دارید؟",
          answer:
            "بله. پلن رایگان پایه به شما امکان می‌دهد پاپلی را با تا ۵ دستگاه متصل و بدون نیاز به کارت بانکی ارزیابی کنید.",
        },
      ],
    },
  },

  ar: {
    breadcrumb: { all: "الأسعار", current: "AIoT" },
    hero: { title: "أسعار منصة AIoT", subtitle: "اختر الخطة السحابية المناسبة لك، أو اطلب تقديراً للتثبيت على بنيتك." },
    tabs: { subscription: "اشتراك سحابي", onpremise: "التثبيت على بنيتك" },
    plansHeading: "خطط الاشتراك السحابي",
    plans: [
      {
        key: "free",
        name: "أساسي",
        price: "0",
        currency: "ر.ق",
        period: "شهرياً",
        description: "للمشاريع الشخصية والتجربة",
        cta: { label: "ابدأ مجاناً", action: "panel" },
        highlights: ["٥ أجهزة متصلة", "الاحتفاظ بالبيانات ٧ أيام"],
      },
      {
        key: "growth",
        name: "بلس",
        badge: "الأكثر شيوعاً",
        price: "75",
        currency: "ر.ق",
        period: "شهرياً",
        description: "للفرق الصغيرة التي تبدأ مع AIoT",
        cta: { label: "اختر بلس", primary: true, action: "panel" },
        highlights: ["٥٠ جهازاً متصلاً", "الاحتفاظ بالبيانات ٩٠ يوماً"],
      },
      {
        key: "professional",
        name: "بريميوم",
        price: "365",
        currency: "ر.ق",
        period: "شهرياً",
        description: "للتوسّع الاستراتيجي في العمليات الصناعية",
        cta: { label: "اختر بريميوم", action: "panel" },
        highlights: ["١٥٠ جهازاً متصلاً", "الاحتفاظ بالبيانات سنة واحدة"],
      },
      {
        key: "enterprise",
        name: "مؤسسي",
        price: "حسب الطلب",
        description: "لعمليات النشر واسعة النطاق وبالغة الأهمية",
        cta: { label: "تواصل مع المبيعات", action: "contact" },
        highlights: ["أجهزة غير محدودة", "احتفاظ حسب الطلب"],
      },
    ],
    compare: {
      heading: "مقارنة الخطط",
      hint: "اسحب الجدول جانبياً لرؤية بقية الخطط.",
      feature: "الميزات والسعات",
      notIncluded: "غير متوفر",
      rows: [
        { label: "الأجهزة المتصلة", values: { free: "٥", growth: "٥٠", professional: "١٥٠", enterprise: "غير محدودة" } },
        { label: "الاحتفاظ بالبيانات", values: { free: "٧ أيام", growth: "٩٠ يوماً", professional: "سنة واحدة", enterprise: "حسب الطلب" } },
        { label: "لوحات المعلومات", values: { free: "٢", growth: "١٠", professional: "غير محدودة", enterprise: "غير محدودة" } },
        { label: "أعضاء الفريق", values: { free: "٥", growth: "١٠", professional: "٢٥", enterprise: "غير محدود" } },
        { label: "قواعد التنبيه", values: { free: "٥", growth: "٥٠", professional: "غير محدودة", enterprise: "غير محدودة" } },
        { label: "رسائل الأجهزة الواردة", values: { free: "١٠٠٬٠٠٠", growth: "٢٬٠٠٠٬٠٠٠", professional: "٢٥٬٠٠٠٬٠٠٠", enterprise: "حسب الطلب" } },
        { label: "تنبيهات SMS", values: { free: null, growth: "متوفر", professional: "متوفر", enterprise: "متوفر" } },
        { label: "أوامر العمل", values: { free: null, growth: "متوفر", professional: "متوفر", enterprise: "متوفر" } },
        { label: "تحديثات OTA", values: { free: null, growth: "متاحة", professional: "متاحة", enterprise: "متاحة" } },
        { label: "وحدات الذكاء الاصطناعي", values: { free: null, growth: "أساسية", professional: "متقدمة", enterprise: "متقدمة" } },
      ],
    },
    band: { heading: "على بنيتك التحتية", body: "شغّل منصة AIoT على خوادم مؤسستك أو شبكتها.", cta: "عرض خيار التثبيت" },
    panels: {
      onpremise: {
        heading: "بابيلي داخل بنيتك التحتية",
        lead:
          "التثبيت المحلي يعني أن المنصة بأكملها تعمل على خوادمك، في مركز بياناتك أو داخل شبكة مصنعك، لا على سحابتنا. اللوحة ولوحات المعلومات والتنبيهات وخدمات الذكاء الاصطناعي هي نفسها تماماً. وما يتغير أن البيانات لا تغادر مؤسستك أبداً. والنشر على سحابة خاصة أو ضمن بنية هجينة يجري بالطريقة نفسها.",
        cards: [
          {
            icon: "shield",
            title: "لمؤسسات لا يجوز أن تغادر بياناتها",
            description:
              "حيثما تفرض اللوائح أو سياسة الأمن أو عقد العميل بقاء البيانات التشغيلية داخل المؤسسة، فهذا هو النموذج الذي يلبي ذلك. ولا يُرسَل إلينا أي شيء.",
          },
          {
            icon: "server",
            title: "أجهزتك وشبكتك",
            description:
              "نثبّت المنصة على خوادم تملكها، داخل قطاع شبكتك الخاص، وتواصل العمل حتى على شبكة بلا منفذ إلى الإنترنت.",
          },
          {
            icon: "wrench",
            title: "نتولى النشر بأنفسنا",
            description:
              "يقدّر فريقنا مع فريقكم حجم الخوادم، ويثبّت المنصة، وينقل ملفات الأجهزة ولوحات المعلومات القائمة لديكم، ويبقى معكم للتحديث والدعم.",
          },
        ],
        note: {
          heading: "ماذا تشمل عملية التثبيت",
          items: [
            "تقدير الحجم وتصميم البنية بالتعاون مع فريق البنية التحتية لديكم",
            "التثبيت، ونقل ما لديكم من لوحات معلومات وملفات أجهزة",
            "المنصة نفسها واللوحة نفسها كما في السحابة، دون التخلي عن أي قدرة",
            "تدريب للمشغّلين ومديري النظام",
            "اتفاقية تحديث ودعم طوال فترة التشغيل",
          ],
          cta: "تواصل معنا بشأن التثبيت المحلي",
        },
      },
    },
    faq: {
      heading: "أسئلة شائعة حول الأسعار",
      items: [
        {
          question: "أي خطة تناسب مؤسستي؟",
          answer:
            "الخطة الأساسية مجانية ومثالية للتجربة، وخطة بلس تناسب الفرق الصغيرة التي تبدأ مع AIoT، وخطة بريميوم تدعم توسّع العمليات الصناعية. أما عمليات النشر بالغة الأهمية فتحدّث إلينا عن الخطة المؤسسية.",
        },
        {
          question: "هل يمكنني ترقية خطتي مع نمو النشر لديّ؟",
          answer:
            "نعم. يمكنك الترقية في أي وقت، وتنتقل أجهزتك ولوحاتك وبياناتك دون انقطاع. يسري التغيير فوراً وتُحتسب الفوترة بالتناسب.",
        },
        {
          question: "هل توفّرون التثبيت على البنية المحلية؟",
          answer:
            "نعم. يمكن لعملاء الخطة المؤسسية تشغيل بابيلي على بنيتهم الخاصة، أو في سحابة خاصة، أو ضمن بنية هجينة.",
        },
        {
          question: "ماذا يحدث إذا تجاوزت حد الأجهزة؟",
          answer:
            "تستمر أجهزتك في العمل. سننبّهك عند اقترابك من الحد لتتمكّن من الترقية إلى خطة تناسب النشر لديك.",
        },
        {
          question: "هل تقدّمون تجربة مجانية؟",
          answer:
            "نعم. تتيح لك الخطة الأساسية المجانية تقييم بابيلي بما يصل إلى ٥ أجهزة متصلة، دون الحاجة إلى بطاقة ائتمان.",
        },
      ],
    },
  },
};
