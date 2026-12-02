import type { Language } from "@/lib/i18n/translations";

/* ------------------------------------------------------------------ */
/* Copy for /aiot-challenge, the AIoT "From sensor to dashboard"       */
/* campaign landing. One block per locale, same shape in each.         */
/* Dates: early access from 20 Azar 1405, open to everyone from 1 Dey  */
/* 1405 (22 December 2026), points counted until 14 Dey 1405 (4        */
/* January 2027).                                                      */
/* ------------------------------------------------------------------ */

export type ChallengeCopy = {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    primary: string;
    secondary: string;
    /** Shown beside the request form. */
    badge80: string;
    badge50: string;
  };
  /** The strip under the hero: a quick way to each section. */
  nav: { label: string; rewards: string; steps: string; paths: string; form: string; faq: string };
  /** The board-to-dashboard scene in the hero. */
  demo: { metric: string; limit: string; alarm: string; send: string };
  rewards: {
    more: string;
    less: string;
    heading: string;
    subheading: string;
    aiot: Reward;
    inference: Reward;
  };
  steps: { heading: string; items: { title: string; text: string }[] };
  paths: {
    start: string;
    heading: string;
    real: { title: string; text: string; points: string };
    virtual: { title: string; text: string; points: string };
  };
  form: {
    heading: string;
    description: string;
    name: string;
    email: string;
    device: string;
    deviceOptions: { value: string; label: string }[];
    goal: string;
    goalPlaceholder: string;
    submit: string;
    sending: string;
    success: string;
    failure: string;
    invalidEmail: string;
  };
  faq: { heading: string; items: { q: string; a: string }[] };
};

type Reward = {
  stage: string;
  value: string;
  title: string;
  terms: string;
  whatHeading: string;
  what: string;
  bullets: string[];
  /** The card's headline benefit: the discount in Toman where the package has a
      price, what it applies to where it does not yet. */
  worth: { label: string; amount: string; note: string };
  /** The AI part of the package, shown as its own block. */
  ai?: { heading: string; items: { title: string; text: string }[] };
};

export const CHALLENGE_COPY: Record<Language, ChallengeCopy> = {
  fa: {
    hero: {
      eyebrow: "چالش پاپلی",
      title: "از اولین داده تا داشبورد، با پاپلی",
      description:
        "دستگاه خود را به پاپلی وصل کنید، داده‌های آن را روی داشبورد ببینید و چالش AIoT را مرحله‌به‌مرحله کامل کنید. هر مرحله امتیاز دارد و با جمع کردن امتیازها جایزه می‌گیرید.",
      primary: "درخواست دسترسی زودهنگام",
      secondary: "مشاهدهٔ جوایز",
      badge80: "۸۰٪ تخفیف سه‌ماههٔ بسته‌های AIoT",
      badge50: "۵۰٪ تخفیف سه‌ماههٔ AI Inference",
    },
    nav: { label: "دسترسی سریع به بخش‌های صفحه", rewards: "جوایز", steps: "مراحل چالش", paths: "مسیر شما", form: "درخواست دسترسی", faq: "پرسش‌های متداول" },
    demo: { metric: "دمای کارگاه", limit: "حد هشدار", alarm: "دما از حد مجاز گذشت", send: "یک داده بفرست" },
    rewards: {
      more: "جزئیات بیشتر",
      less: "بستن جزئیات",
      heading: "دو جایزه، دو مرحله",
      subheading: "با رسیدن به ۶۰ امتیاز جایزهٔ اول و با رسیدن به ۱۲۰ امتیاز جایزهٔ دوم را دریافت می‌کنید.",
      aiot: {
        stage: "مرحلهٔ ۶۰ امتیازی",
        value: "80%",
        title: "تخفیف بسته‌های محصول AIoT",
        terms: "برای هر بسته‌ای که انتخاب کنید، به مدت سه ماه متوالی",
        worth: {
          label: "به ارزش حداکثر",
          amount: "۱۱٬۹۵۲٬۰۰۰ تومان",
          note: "سه ماه بستهٔ پرو محصول AIoT ۱۴٬۹۴۰٬۰۰۰ تومان است که با این جایزه شما تنها ۲٬۹۸۸٬۰۰۰ تومان می‌پردازید.",
        },
        ai: {
          heading: "هوش مصنوعی صنعتی در همین محصول",
          items: [
            { title: "پیش‌بینی خرابی", text: "سطح ریسک و زمان احتمالی خرابی هر دستگاه را پیش از توقف کار نشان می‌دهد" },
            { title: "تشخیص ناهنجاری", text: "رفتار غیرعادی دستگاه را به‌طور خودکار شناسایی می‌کند و علت احتمالی آن را نشان می‌دهد" },
            { title: "تحلیل روند", text: "روند تغییر هر سنجه و فرصت‌های بهبود را نشان می‌دهد" },
            { title: "دستیار هوش مصنوعی", text: "به پرسش‌های شما دربارهٔ داده‌های دستگاه‌ها همراه با نمودار پاسخ می‌دهد" },
          ],
        },
        whatHeading: "این جایزه چه ارزشی دارد؟",
        what:
          "با بسته‌های AIoT می‌توانید زیرساخت هوشمند پاپلی، یعنی همان محیطی را که چالش در آن انجام می‌شود، برای دستگاه‌های واقعی خود به کار بگیرید. با این جایزه، هر بسته را به مدت سه ماه با یک‌پنجم قیمت خریداری می‌کنید.",
        bullets: [
          "اتصال دستگاه‌ها از طریق MQTT و HTTP",
          "داشبورد زنده، نمودار و قوانین هشدار با اطلاع‌رسانی از طریق ایمیل، پیامک و پنل",
          "دستور کار برای پیگیری تعمیرات از ابتدا تا پایان",
          "به‌روزرسانی دستگاه‌ها از راه دور (OTA)",
          "نگهداری تاریخچهٔ داده‌ها، تا یک سال در بستهٔ پرو",
        ],
      },
      inference: {
        stage: "مرحلهٔ ۱۲۰ امتیازی",
        value: "50%",
        worth: { label: "قابل استفاده روی", amount: "همهٔ بسته‌ها", note: "هر تعداد بسته که در این سه ماه خریداری کنید، با نیمی از قیمت محاسبه می‌شود." },
        title: "تخفیف سه‌ماههٔ AI Inference",
        terms: "برای همهٔ بسته‌های AI Inference در طول سه ماه، بدون محدودیت در تعداد برندگان",
        whatHeading: "AI Inference چیست؟",
        what:
          "AI Inference سرویس مدل‌های هوش مصنوعی پاپلی است. با یک کلید API به مدل‌های مختلف دسترسی پیدا می‌کنید و برای هر کار، مدل مناسب را انتخاب می‌کنید. با این جایزه، همهٔ بسته‌ها را به مدت سه ماه با نیمی از قیمت خریداری می‌کنید.",
        bullets: [
          "مدل‌های متن، کد و امبدینگ در یک سرویس",
          "API سازگار با OpenAI، بدون نیاز به بازنویسی کد",
          "آزمایشگاه پنل برای آزمایش و مقایسهٔ مدل‌ها",
        ],
      },
    },
    steps: {
      heading: "مراحل چالش",
      items: [
        { title: "ورود به پنل", text: "با همان ایمیلی که در فرم ثبت کرده‌اید وارد پنل شوید و چالش را آغاز کنید." },
        { title: "اتصال دستگاه", text: "یک ESP32 یا هر برد دیگری را که از MQTT پشتیبانی می‌کند وصل کنید یا یک دستگاه مجازی بسازید." },
        { title: "داشبورد و هشدار", text: "داده‌ها را روی داشبورد ببینید، سنجهٔ دوم را اضافه کنید و یک هشدار آزمایشی بسازید." },
      ],
    },
    paths: {
      start: "شروع چالش",
      heading: "با برد یا بدون برد شروع کنید",
      real: {
        title: "برد دارم",
        text: "از ESP32 یا هر برد دیگری که داده را از طریق MQTT ارسال می‌کند استفاده کنید. در این مسیر، هر پنج مرحله امتیاز کامل دارد.",
        points: "تا ۱۲۰ امتیاز",
      },
      virtual: {
        title: "فعلاً برد ندارم",
        text: "در پنل یک دستگاه مجازی بسازید تا پاپلی داده‌های آن را به جای شما ارسال کند. هر زمان برد تهیه کردید، مراحل را با آن تکرار کنید تا امتیاز کامل بگیرید.",
        points: "تا ۶۰ امتیاز",
      },
    },
    form: {
      heading: "درخواست دسترسی زودهنگام",
      description:
        "دسترسی زودهنگام برای متقاضیان منتخب است و چالش از ۱ دی ۱۴۰۵ برای همه باز می‌شود. در صورت انتخاب، لینک صفحهٔ چالش به ایمیل شما ارسال می‌شود.",
      name: "نام و نام خانوادگی",
      email: "ایمیل",
      device: "دستگاه شما",
      deviceOptions: [
        { value: "esp32", label: "ESP32" },
        { value: "other-board", label: "برد دیگر با MQTT" },
        { value: "no-board", label: "فعلاً برد ندارم" },
      ],
      goal: "هدف شما از شرکت در چالش",
      goalPlaceholder: "برای نمونه، پایش دمای کارگاه یا پروژهٔ دانشگاهی",
      submit: "ارسال درخواست",
      sending: "در حال ارسال...",
      success: "درخواست شما ثبت شد. نتیجه از طریق ایمیل به شما اطلاع داده می‌شود.",
      failure: "ارسال درخواست انجام نشد. لطفاً دوباره تلاش کنید.",
      invalidEmail: "لطفاً یک ایمیل معتبر وارد کنید.",
    },
    faq: {
      heading: "پرسش‌های متداول",
      items: [
        {
          q: "چه کسانی می‌توانند شرکت کنند؟",
          a: "همهٔ کسانی که در پاپلی حساب دارند. تا ۱ دی ۱۴۰۵ دسترسی فقط برای متقاضیان منتخب فرم فراهم است و پس از آن، چالش برای همه باز می‌شود.",
        },
        {
          q: "بدون برد هم می‌توانم شرکت کنم؟",
          a: "بله. کافی است در پنل یک دستگاه مجازی بسازید. با دستگاه مجازی تا ۶۰ امتیاز می‌گیرید و با افزودن برد واقعی می‌توانید به ۱۲۰ امتیاز برسید.",
        },
        {
          q: "جایزه را چگونه دریافت می‌کنم؟",
          a: "کد تخفیف در صفحهٔ چالش در پنل نمایش داده می‌شود. برای دریافت آن به شمارهٔ موبایل تأییدشده نیاز دارید و با هر شماره، هر جایزه تنها یک بار قابل دریافت است.",
        },
        {
          q: "امتیازها تا چه زمانی ثبت می‌شوند؟",
          a: "تا ۱۴ دی ۱۴۰۵. تخفیف ۸۰٪ بسته‌های AIoT و تخفیف ۵۰٪ AI Inference، هر یک از زمان دریافت کد سه ماه اعتبار دارد.",
        },
        {
          q: "آیا تعداد برندگان محدود است؟",
          a: "خیر. هر شرکت‌کننده‌ای که به ۶۰ یا ۱۲۰ امتیاز برسد، جایزهٔ همان مرحله را دریافت می‌کند.",
        },
        {
          q: "اگر در مرحله‌ای به مشکل بخورم چه کنم؟",
          a: "هر مرحله در صفحهٔ چالش یک لینک «راهنما» به آموزش مربوط در docs.paapeli.com دارد. مشکل خود را نیز می‌توانید از همان صفحه گزارش کنید.",
        },
      ],
    },
  },
  en: {
    hero: {
      eyebrow: "Paapeli challenge",
      title: "From your first data to a dashboard, with Paapeli",
      description:
        "Connect your device to Paapeli, see its data on a dashboard and complete the AIoT challenge step by step. Every step earns points, and points earn rewards.",
      primary: "Request early access",
      secondary: "See the rewards",
      badge80: "80% off AIoT packages for 3 months",
      badge50: "50% off AI Inference for 3 months",
    },
    nav: { label: "Jump to a section of this page", rewards: "Rewards", steps: "Steps", paths: "Your path", form: "Request access", faq: "FAQ" },
    demo: { metric: "Workshop temperature", limit: "Alarm limit", alarm: "Temperature is over the limit", send: "Send a reading" },
    rewards: {
      more: "More details",
      less: "Close details",
      heading: "Two rewards, two stages",
      subheading: "Reach 60 points for the first reward and 120 points for the second.",
      aiot: {
        stage: "60-point stage",
        value: "80%",
        title: "off AIoT packages",
        terms: "On any package you choose, for three months in a row",
        worth: {
          label: "Worth up to",
          amount: "11,952,000 Toman",
          note: "Three months of the AIoT Pro package cost 14,940,000 Toman. With this reward you pay only 2,988,000 Toman.",
        },
        ai: {
          heading: "Industrial AI, built into the product",
          items: [
            { title: "Failure forecasts", text: "Each device's risk level and likely failure date, before work stops" },
            { title: "Anomaly detection", text: "Finds unusual device behaviour by itself and shows the likely cause" },
            { title: "Trend analysis", text: "Shows where every metric is heading and where there is room to improve" },
            { title: "AI Co-Pilot", text: "Ask about your device data and get the answer with a chart" },
          ],
        },
        whatHeading: "What is it worth?",
        what:
          "AIoT packages put Paapeli Smart Infrastructure, the same place you complete the challenge in, to work for your real devices. With this reward you buy any package at a fifth of its price for three months.",
        bullets: [
          "Connect devices over MQTT and HTTP",
          "Live dashboards, charts and alarm rules, with notifications by email, SMS and in the panel",
          "Work orders to follow repairs through to the end",
          "Over-the-air device updates",
          "Data history, up to one year in the Pro package",
        ],
      },
      inference: {
        stage: "120-point stage",
        value: "50%",
        worth: { label: "Good for", amount: "Every package", note: "Every package you buy in these three months is half price, however many you buy." },
        title: "off AI Inference for 3 months",
        terms: "On every AI Inference package you buy for three months, with no limit on winners",
        whatHeading: "What is AI Inference?",
        what:
          "AI Inference is Paapeli's AI model service. One API key gives you access to many different AI models, so you can pick the one that suits each job. With this reward, every package is half price for three months.",
        bullets: [
          "Text, code and embedding models in one place",
          "An OpenAI-compatible API, so your code stays the same",
          "A playground in the panel to try and compare models",
        ],
      },
    },
    steps: {
      heading: "Challenge steps",
      items: [
        { title: "Sign in", text: "Sign in to the panel with the email you entered on the form and start the challenge." },
        { title: "Connect a device", text: "Connect an ESP32 or any board that sends MQTT, or create a virtual device." },
        { title: "Dashboard and alarm", text: "See the data on a dashboard, add a second metric and set up a test alarm." },
      ],
    },
    paths: {
      start: "Start the challenge",
      heading: "Start with a board or without one",
      real: {
        title: "I have a board",
        text: "An ESP32 or any board that sends data over MQTT. All five steps earn full points.",
        points: "Up to 120 points",
      },
      virtual: {
        title: "No board yet",
        text: "Create a virtual device in the panel and Paapeli sends its data for you. Redo the steps with a real board later to earn full points.",
        points: "Up to 60 points",
      },
    },
    form: {
      heading: "Request early access",
      description:
        "Early access is for selected applicants, and the challenge opens to everyone on 22 December 2026. If you are selected, we email you the link to the challenge page.",
      name: "Full name",
      email: "Email",
      device: "Your device",
      deviceOptions: [
        { value: "esp32", label: "ESP32" },
        { value: "other-board", label: "Another board with MQTT" },
        { value: "no-board", label: "No board yet" },
      ],
      goal: "What you want to build",
      goalPlaceholder: "For example, workshop temperature monitoring or a university project",
      submit: "Send request",
      sending: "Sending...",
      success: "Your request has been received. We will email you the result.",
      failure: "Your request could not be sent. Please try again.",
      invalidEmail: "Please enter a valid email address.",
    },
    faq: {
      heading: "Frequently asked questions",
      items: [
        {
          q: "Who can take part?",
          a: "Anyone with a Paapeli account. Until 22 December 2026 access is for selected applicants only, and from then on it is open to everyone.",
        },
        {
          q: "I don't have a board. Can I still take part?",
          a: "Yes. Create a virtual device in the panel. A virtual device earns up to 60 points, and adding a real board takes you to 120.",
        },
        {
          q: "How do I receive a reward?",
          a: "The discount code appears on the challenge page in the panel. A verified mobile number is needed to receive it, and each number receives each reward once.",
        },
        {
          q: "Until when are points counted?",
          a: "Until 4 January 2027. The 80% AIoT discount and the 50% AI Inference discount are each valid for three months after you receive the code.",
        },
        {
          q: "Is the number of winners limited?",
          a: "No. Everyone who reaches 60 or 120 points receives that stage's reward.",
        },
        {
          q: "What if I get stuck on a step?",
          a: "Every step on the challenge page has a Guide link to the tutorial for that task on docs.paapeli.com. You can also report a problem from the same page.",
        },
      ],
    },
  },
  ar: {
    hero: {
      eyebrow: "تحدي Paapeli",
      title: "من أول بيانات إلى لوحة المعلومات، مع Paapeli",
      description:
        "اربط جهازك بـ Paapeli، وشاهد بياناته في لوحة معلومات، وأكمل تحدي AIoT خطوة بخطوة. كل خطوة تمنحك نقاطاً، والنقاط تمنحك الجوائز.",
      primary: "طلب الوصول المبكر",
      secondary: "عرض الجوائز",
      badge80: "خصم ٨٠٪ على باقات AIoT لثلاثة أشهر",
      badge50: "خصم ٥٠٪ على AI Inference لثلاثة أشهر",
    },
    nav: { label: "الانتقال إلى أقسام الصفحة", rewards: "الجوائز", steps: "مراحل التحدي", paths: "مسارك", form: "طلب الوصول", faq: "الأسئلة الشائعة" },
    demo: { metric: "حرارة الورشة", limit: "حد الإنذار", alarm: "تجاوزت الحرارة الحد", send: "أرسل قراءة" },
    rewards: {
      more: "مزيد من التفاصيل",
      less: "إغلاق التفاصيل",
      heading: "جائزتان ومرحلتان",
      subheading: "تحصل على الجائزة الأولى عند ٦٠ نقطة وعلى الثانية عند ١٢٠ نقطة.",
      aiot: {
        stage: "مرحلة الـ ٦٠ نقطة",
        value: "80%",
        title: "خصم على باقات AIoT",
        terms: "على أي باقة تختارها، لثلاثة أشهر متتالية",
        worth: {
          label: "بقيمة تصل إلى",
          amount: "١١٬٩٥٢٬٠٠٠ تومان",
          note: "تكلّف باقة Pro لمنتج AIoT ١٤٬٩٤٠٬٠٠٠ تومان لثلاثة أشهر، وبهذه الجائزة تدفع ٢٬٩٨٨٬٠٠٠ تومان فقط.",
        },
        ai: {
          heading: "ذكاء اصطناعي صناعي داخل المنتج نفسه",
          items: [
            { title: "التنبؤ بالأعطال", text: "مستوى خطورة كل جهاز وموعد العطل المحتمل قبل توقف العمل" },
            { title: "كشف الحالات الشاذة", text: "يكتشف السلوك غير المعتاد للجهاز تلقائياً ويعرض السبب المحتمل" },
            { title: "تحليل الاتجاهات", text: "يبيّن إلى أين يتجه كل مقياس وأين توجد فرصة للتحسين" },
            { title: "المساعد الذكي", text: "اسأل عن بيانات أجهزتك واحصل على الإجابة مع مخطط" },
          ],
        },
        whatHeading: "ما قيمة هذه الجائزة؟",
        what:
          "تتيح لك باقات AIoT استخدام البنية التحتية الذكية من Paapeli مع أجهزتك الحقيقية، وهي البيئة نفسها التي تُنجز فيها التحدي. بهذه الجائزة تشتري أي باقة بخُمس سعرها لثلاثة أشهر.",
        bullets: [
          "ربط الأجهزة عبر MQTT وHTTP",
          "لوحات معلومات حية ومخططات وقواعد إنذار مع إشعارات عبر البريد وSMS واللوحة",
          "أوامر عمل لمتابعة الإصلاحات حتى نهايتها",
          "تحديثات OTA للأجهزة عن بُعد",
          "الاحتفاظ بسجل البيانات حتى سنة في باقة Pro",
        ],
      },
      inference: {
        stage: "مرحلة الـ ١٢٠ نقطة",
        value: "50%",
        worth: { label: "صالحة على", amount: "كل الباقات", note: "كل باقة تشتريها خلال هذه الأشهر الثلاثة بنصف السعر مهما كان عددها." },
        title: "خصم على AI Inference لثلاثة أشهر",
        terms: "على كل باقات AI Inference التي تشتريها خلال ثلاثة أشهر، دون حد لعدد الفائزين",
        whatHeading: "ما هو AI Inference؟",
        what:
          "AI Inference خدمة نماذج الذكاء الاصطناعي من Paapeli. بمفتاح API واحد تصل إلى نماذج ذكاء اصطناعي مختلفة وتختار الأنسب لكل عمل. بهذه الجائزة تشتري كل الباقات بنصف السعر طوال ثلاثة أشهر.",
        bullets: [
          "نماذج النص والبرمجة والتضمين في مكان واحد",
          "واجهة API متوافقة مع OpenAI دون تغيير في الكود",
          "بيئة تجربة في اللوحة لتجربة النماذج ومقارنتها",
        ],
      },
    },
    steps: {
      heading: "مراحل التحدي",
      items: [
        { title: "تسجيل الدخول", text: "سجّل الدخول إلى اللوحة بالبريد الذي أدخلته في النموذج وابدأ التحدي." },
        { title: "ربط جهاز", text: "اربط ESP32 أو أي لوحة ترسل عبر MQTT، أو أنشئ جهازاً افتراضياً." },
        { title: "لوحة معلومات وإنذار", text: "شاهد البيانات في لوحة معلومات، وأضف مقياساً ثانياً، وأنشئ إنذاراً تجريبياً." },
      ],
    },
    paths: {
      start: "ابدأ التحدي",
      heading: "ابدأ بلوحة أو من دونها",
      real: {
        title: "لديّ لوحة",
        text: "ESP32 أو أي لوحة ترسل البيانات عبر MQTT. تحصل الخطوات الخمس على نقاطها كاملة.",
        points: "حتى ١٢٠ نقطة",
      },
      virtual: {
        title: "لا أملك لوحة بعد",
        text: "أنشئ جهازاً افتراضياً في اللوحة وسترسل Paapeli بياناته نيابة عنك. كرّر الخطوات لاحقاً بلوحة حقيقية لتحصل على النقاط كاملة.",
        points: "حتى ٦٠ نقطة",
      },
    },
    form: {
      heading: "طلب الوصول المبكر",
      description:
        "الوصول المبكر للمتقدمين المختارين، ويُفتح التحدي للجميع في ٢٢ ديسمبر ٢٠٢٦. وإذا تم اختيارك، نرسل رابط صفحة التحدي إلى بريدك.",
      name: "الاسم الكامل",
      email: "البريد الإلكتروني",
      device: "جهازك",
      deviceOptions: [
        { value: "esp32", label: "ESP32" },
        { value: "other-board", label: "لوحة أخرى تدعم MQTT" },
        { value: "no-board", label: "لا أملك لوحة بعد" },
      ],
      goal: "ما الذي تريد بناءه",
      goalPlaceholder: "مثلاً مراقبة حرارة الورشة أو مشروع جامعي",
      submit: "إرسال الطلب",
      sending: "جارٍ الإرسال...",
      success: "تم استلام طلبك. سنرسل النتيجة إلى بريدك الإلكتروني.",
      failure: "تعذّر إرسال الطلب. يرجى المحاولة مرة أخرى.",
      invalidEmail: "يرجى إدخال بريد إلكتروني صالح.",
    },
    faq: {
      heading: "الأسئلة الشائعة",
      items: [
        {
          q: "من يمكنه المشاركة؟",
          a: "كل من لديه حساب في Paapeli. حتى ٢٢ ديسمبر ٢٠٢٦ يقتصر الوصول على المتقدمين المختارين، ثم يُفتح للجميع.",
        },
        {
          q: "لا أملك لوحة. هل يمكنني المشاركة؟",
          a: "نعم. أنشئ جهازاً افتراضياً في اللوحة. يحصل الجهاز الافتراضي على ٦٠ نقطة كحد أقصى، وبإضافة لوحة حقيقية تصل إلى ١٢٠.",
        },
        {
          q: "كيف أستلم الجائزة؟",
          a: "يظهر رمز الخصم في صفحة التحدي في اللوحة. يلزم رقم جوال مؤكد لاستلامه، وكل رقم يستلم كل جائزة مرة واحدة.",
        },
        {
          q: "حتى متى تُحتسب النقاط؟",
          a: "حتى ٤ يناير ٢٠٢٧. خصم ٨٠٪ على باقات AIoT وخصم ٥٠٪ على AI Inference صالحان لثلاثة أشهر بعد استلام الرمز.",
        },
        {
          q: "هل عدد الفائزين محدود؟",
          a: "لا. كل من يصل إلى ٦٠ أو ١٢٠ نقطة يحصل على جائزة تلك المرحلة.",
        },
        {
          q: "ماذا لو توقفت عند خطوة؟",
          a: "لكل خطوة في صفحة التحدي رابط «الدليل» إلى شرح تلك المهمة في docs.paapeli.com. ويمكنك أيضاً الإبلاغ عن مشكلة من الصفحة نفسها.",
        },
      ],
    },
  },
};
