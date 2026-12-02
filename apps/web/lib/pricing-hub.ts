/* ------------------------------------------------------------------ */
/* Copy of the general pricing page (/pricing), one block per locale.  */
/* It explains the ways to pay and links to each product's own page.   */
/*                                                                    */
/* A product whose prices are out gets `href`. The others say so, and  */
/* lead to the contact form.                                           */
/* ------------------------------------------------------------------ */

export type ModelKey = "subscription" | "payg" | "onpremise";
export type ProductKey = "aiot" | "inference" | "cloud" | "gpu";

type Product = { key: ProductKey; name: string; description: string; points: string[]; href?: string };

export type PricingHubCopy = {
  hero: { badge: string; title: string; description: string; primary: string; secondary: string };
  models: { heading: string; subheading: string; items: { key: ModelKey; title: string; text: string; best: string }[] };
  products: { heading: string; subheading: string; see: string; from: string; pending: string; ask: string; items: Product[] };
  steps: { heading: string; items: { title: string; text: string }[] };
  onpremise: { heading: string; body: string; points: string[]; cta: string };
  faq: { heading: string; items: { question: string; answer: string }[] };
};

export const PRICING_HUB_COPY: Record<string, PricingHubCopy> = {
  en: {
    hero: {
      badge: "Pricing",
      title: "Paapeli product pricing",
      description:
        "How you pay and where the product runs depend on the product you choose. Look through the options first, then open the pricing of the product you need.",
      primary: "See the products",
      secondary: "Talk to sales",
    },
    models: {
      heading: "Ways to pay and deploy",
      subheading: "Each product's pricing page shows which of these it offers.",
      items: [
        { key: "subscription", title: "Subscription", text: "Choose a plan with a set price and capacity. The plans can be compared on the product's pricing page.", best: "For a known, steady need" },
        { key: "payg", title: "Pay-as-you-go", text: "In products with this option, the cost follows how much you use, in that product's own unit.", best: "For variable use" },
        { key: "onpremise", title: "On your infrastructure", text: "The product runs on your organisation's servers or network. The cost is estimated for each project.", best: "For data that must stay inside" },
      ],
    },
    products: {
      heading: "Products",
      subheading: "Choose a product to see its plans and capacities.",
      see: "See pricing",
      from: "Free plan available",
      pending: "Pricing not published yet",
      ask: "Ask about this product",
      items: [
        { key: "aiot", name: "AIoT", description: "Connect and monitor industrial devices", points: ["Dashboards, alarms and work orders", "Anomaly detection and failure forecasting", "Cloud or on-premise"], href: "/pricing/aiot" },
        { key: "inference", name: "AI Inference", description: "Run AI models through an API", points: ["Access to a range of models", "One API for your applications"] },
        { key: "cloud", name: "Cloud Server", description: "Cloud computing infrastructure", points: ["Virtual servers and networking", "Managed from the Paapeli panel"] },
        { key: "gpu", name: "GPU Servers", description: "Servers with graphics processors", points: ["For training and running models", "Managed from the Paapeli panel"] },
      ],
    },
    steps: {
      heading: "How to choose",
      items: [
        { title: "Choose the product", text: "Start from the work you need done: connecting devices, running models or computing power." },
        { title: "Estimate the capacity", text: "For AIoT, the number of devices and how long you keep their data decide the plan." },
        { title: "Start small", text: "Begin with the free AIoT plan and move up when your project grows." },
      ],
    },
    onpremise: {
      heading: "Does your data have to stay inside the organisation?",
      body: "The AIoT platform can run entirely on your own servers and network, with the same panel as the cloud.",
      points: ["Sizing together with your team", "Installation and training", "Updates and support"],
      cta: "See the on-premise option",
    },
    faq: {
      heading: "Common questions",
      items: [
        { question: "Which products have published prices?", answer: "AIoT. The prices of AI Inference, Cloud Server and GPU Servers will be added to this page when they are published. Until then, contact us about them." },
        { question: "Can I start without paying?", answer: "Yes. The free AIoT plan covers up to 5 connected devices and 7 days of data retention." },
        { question: "How is an on-premise deployment priced?", answer: "It depends on the number of devices, the data volume and your servers. We estimate it with you for each project." },
        { question: "I am not sure which plan I need. What should I do?", answer: "Send us the number of your devices and what you want to monitor through the contact form, and we will suggest a plan." },
      ],
    },
  },
  fa: {
    hero: {
      badge: "تعرفه‌ها",
      title: "تعرفهٔ محصولات پاپلی",
      description:
        "شیوهٔ پرداخت و محل استقرار به محصولی که انتخاب می‌کنید بستگی دارد. ابتدا گزینه‌ها را مرور کنید، سپس تعرفهٔ محصول موردنظرتان را ببینید.",
      primary: "مشاهدهٔ محصولات",
      secondary: "گفت‌وگو با فروش",
    },
    models: {
      heading: "مدل‌های پرداخت و استقرار",
      subheading: "گزینه‌های قابل ارائه در صفحهٔ تعرفهٔ هر محصول مشخص شده‌اند.",
      items: [
        { key: "subscription", title: "اشتراک", text: "یک پلن با قیمت و ظرفیت مشخص انتخاب می‌کنید. امکانات هر پلن در صفحهٔ تعرفهٔ محصول قابل مقایسه‌اند.", best: "برای نیاز مشخص و ثابت" },
        { key: "payg", title: "پرداخت به‌اندازهٔ مصرف", text: "در محصولات دارای این گزینه، هزینه بر اساس میزان استفاده و واحد مصرف همان محصول محاسبه می‌شود.", best: "برای مصرف متغیر" },
        { key: "onpremise", title: "استقرار روی زیرساخت شما", text: "محصول روی سرورها یا شبکهٔ سازمان شما اجرا می‌شود. هزینه بر اساس نیاز پروژه برآورد می‌شود.", best: "برای داده‌ای که باید داخل سازمان بماند" },
      ],
    },
    products: {
      heading: "محصولات",
      subheading: "برای دیدن پلن‌ها و ظرفیت‌ها، محصول خود را انتخاب کنید.",
      see: "مشاهدهٔ تعرفه‌ها",
      from: "دارای پلن رایگان",
      pending: "تعرفه منتشر نشده",
      ask: "پرسش دربارهٔ این محصول",
      items: [
        { key: "aiot", name: "AIoT", description: "اتصال و پایش دستگاه‌های صنعتی", points: ["داشبورد، هشدار و دستور کار", "تشخیص ناهنجاری و پیش‌بینی خرابی", "ابری یا روی زیرساخت شما"], href: "/pricing/aiot" },
        { key: "inference", name: "AI Inference", description: "اجرای مدل‌های هوش مصنوعی", points: ["دسترسی به مدل‌های گوناگون", "یک API برای برنامه‌های شما"] },
        { key: "cloud", name: "Cloud Server", description: "زیرساخت پردازشی ابری", points: ["سرور مجازی و شبکه", "مدیریت از پنل پاپلی"] },
        { key: "gpu", name: "GPU Servers", description: "سرورهای مجهز به پردازندهٔ گرافیکی", points: ["برای آموزش و اجرای مدل‌ها", "مدیریت از پنل پاپلی"] },
      ],
    },
    steps: {
      heading: "چگونه انتخاب کنیم",
      items: [
        { title: "محصول را انتخاب کنید", text: "از کاری که لازم دارید شروع کنید: اتصال دستگاه‌ها، اجرای مدل‌ها یا توان پردازشی." },
        { title: "ظرفیت را برآورد کنید", text: "در AIoT، تعداد دستگاه‌ها و مدت نگهداری داده پلن مناسب را مشخص می‌کند." },
        { title: "کوچک شروع کنید", text: "با پلن رایگان AIoT شروع کنید و با بزرگ‌تر شدن پروژه، پلن بالاتر را انتخاب کنید." },
      ],
    },
    onpremise: {
      heading: "داده باید داخل سازمان بماند؟",
      body: "پلتفرم AIoT می‌تواند به‌طور کامل روی سرورها و شبکهٔ خودتان اجرا شود، با همان پنل نسخهٔ ابری.",
      points: ["برآورد ظرفیت همراه با تیم شما", "نصب و آموزش", "به‌روزرسانی و پشتیبانی"],
      cta: "مشاهدهٔ گزینهٔ استقرار",
    },
    faq: {
      heading: "پرسش‌های رایج",
      items: [
        { question: "تعرفهٔ کدام محصولات منتشر شده است؟", answer: "تعرفهٔ AIoT منتشر شده است. تعرفهٔ AI Inference، Cloud Server و GPU Servers پس از انتشار به همین صفحه اضافه می‌شود. تا آن زمان دربارهٔ آن‌ها با ما تماس بگیرید." },
        { question: "می‌توانم بدون پرداخت شروع کنم؟", answer: "بله. پلن رایگان AIoT تا ۵ دستگاه متصل و ۷ روز نگهداری داده را پوشش می‌دهد." },
        { question: "هزینهٔ استقرار روی زیرساخت ما چگونه محاسبه می‌شود؟", answer: "به تعداد دستگاه‌ها، حجم داده و سرورهای شما بستگی دارد و برای هر پروژه همراه با شما برآورد می‌شود." },
        { question: "نمی‌دانم کدام پلن مناسب من است. چه کنم؟", answer: "تعداد دستگاه‌ها و آنچه می‌خواهید پایش کنید را از فرم تماس بفرستید تا پلن مناسب را پیشنهاد دهیم." },
      ],
    },
  },
  ar: {
    hero: {
      badge: "الأسعار",
      title: "أسعار منتجات بابيلي",
      description:
        "تعتمد طريقة الدفع ومكان التشغيل على المنتج الذي تختاره. راجع الخيارات أولاً، ثم افتح أسعار المنتج الذي تحتاجه.",
      primary: "عرض المنتجات",
      secondary: "تحدث إلى المبيعات",
    },
    models: {
      heading: "نماذج الدفع والنشر",
      subheading: "توضح صفحة أسعار كل منتج الخيارات المتاحة فيه.",
      items: [
        { key: "subscription", title: "اشتراك", text: "تختار خطة بسعر وسعة محددين، ويمكن مقارنة الخطط في صفحة أسعار المنتج.", best: "للاحتياج الثابت والمعروف" },
        { key: "payg", title: "الدفع حسب الاستخدام", text: "في المنتجات التي توفر هذا الخيار، تُحسب التكلفة حسب مقدار الاستخدام ووحدة ذلك المنتج.", best: "للاستخدام المتغير" },
        { key: "onpremise", title: "التثبيت على بنيتك", text: "يعمل المنتج على خوادم مؤسستك أو شبكتها، وتُقدَّر التكلفة حسب احتياج المشروع.", best: "للبيانات التي يجب أن تبقى داخل المؤسسة" },
      ],
    },
    products: {
      heading: "المنتجات",
      subheading: "اختر منتجاً لعرض خططه وسعاته.",
      see: "عرض الأسعار",
      from: "تتوفر خطة مجانية",
      pending: "لم تُنشر الأسعار بعد",
      ask: "استفسر عن هذا المنتج",
      items: [
        { key: "aiot", name: "AIoT", description: "ربط الأجهزة الصناعية ومراقبتها", points: ["لوحات وتنبيهات وأوامر عمل", "اكتشاف الشذوذ والتنبؤ بالأعطال", "سحابياً أو على بنيتك"], href: "/pricing/aiot" },
        { key: "inference", name: "AI Inference", description: "تشغيل نماذج الذكاء الاصطناعي", points: ["الوصول إلى نماذج متنوعة", "واجهة برمجية واحدة لتطبيقاتك"] },
        { key: "cloud", name: "Cloud Server", description: "بنية حوسبة سحابية", points: ["خوادم افتراضية وشبكات", "إدارة من لوحة بابيلي"] },
        { key: "gpu", name: "GPU Servers", description: "خوادم مزودة بمعالجات رسومية", points: ["لتدريب النماذج وتشغيلها", "إدارة من لوحة بابيلي"] },
      ],
    },
    steps: {
      heading: "كيف تختار",
      items: [
        { title: "اختر المنتج", text: "ابدأ من العمل الذي تحتاجه: ربط الأجهزة أو تشغيل النماذج أو قدرة الحوسبة." },
        { title: "قدّر السعة", text: "في AIoT يحدد عدد الأجهزة ومدة الاحتفاظ بالبيانات الخطة المناسبة." },
        { title: "ابدأ صغيراً", text: "ابدأ بخطة AIoT المجانية وانتقل إلى خطة أعلى مع نمو مشروعك." },
      ],
    },
    onpremise: {
      heading: "هل يجب أن تبقى بياناتك داخل المؤسسة؟",
      body: "يمكن تشغيل منصة AIoT بالكامل على خوادمك وشبكتك، باللوحة نفسها كما في السحابة.",
      points: ["تقدير السعة مع فريقك", "التثبيت والتدريب", "التحديث والدعم"],
      cta: "عرض خيار التثبيت",
    },
    faq: {
      heading: "أسئلة شائعة",
      items: [
        { question: "ما المنتجات التي نُشرت أسعارها؟", answer: "نُشرت أسعار AIoT. وستُضاف أسعار AI Inference وCloud Server وGPU Servers إلى هذه الصفحة عند نشرها. حتى ذلك الحين تواصل معنا بشأنها." },
        { question: "هل يمكنني البدء دون دفع؟", answer: "نعم. تغطي خطة AIoT المجانية ما يصل إلى ٥ أجهزة متصلة و٧ أيام من الاحتفاظ بالبيانات." },
        { question: "كيف تُحسب تكلفة التثبيت على بنيتنا؟", answer: "تعتمد على عدد الأجهزة وحجم البيانات وخوادمكم، ونقدّرها معكم لكل مشروع." },
        { question: "لست متأكداً من الخطة المناسبة. ماذا أفعل؟", answer: "أرسل عدد أجهزتك وما تريد مراقبته عبر نموذج التواصل، وسنقترح عليك الخطة المناسبة." },
      ],
    },
  },
};
