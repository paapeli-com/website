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
  demo: { metric: string; sample: string; limit: string; alarm: string; send: string };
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
        "دادهٔ دستگاه خود را در پاپلی ببینید، داشبوردتان را بسازید و چالش AIoT را مرحله‌به‌مرحله کامل کنید. با هر مرحله امتیاز می‌گیرید و با امتیاز، جایزه.",
      primary: "درخواست دسترسی زودهنگام",
      secondary: "جایزه‌ها چیست؟",
      badge80: "۸۰٪ تخفیف سه‌ماههٔ بسته‌های AIoT",
      badge50: "۵۰٪ تخفیف سه‌ماههٔ AI Inference",
    },
    nav: { label: "دسترسی سریع به بخش‌های صفحه", rewards: "جوایز", steps: "مراحل چالش", paths: "مسیر شما", form: "درخواست دسترسی", faq: "پرسش‌های متداول" },
    demo: { metric: "دمای کارگاه", sample: "دادهٔ نمونه", limit: "حد هشدار", alarm: "دما از حد گذشت", send: "یک داده بفرست" },
    rewards: {
      more: "جزئیات بیشتر",
      less: "بستن جزئیات",
      heading: "دو جایزه، دو مرحله",
      subheading: "با ۶۰ امتیاز جایزهٔ اول و با ۱۲۰ امتیاز جایزهٔ دوم را می‌گیرید.",
      aiot: {
        stage: "مرحلهٔ ۶۰ امتیاز",
        value: "80%",
        title: "تخفیف بسته‌های محصول AIoT",
        terms: "روی هر بسته‌ای که انتخاب کنید، تا سه ماه پشت سر هم",
        worth: {
          label: "ارزش تا",
          amount: "۱۱٬۹۵۲٬۰۰۰ تومان",
          note: "سه ماه بستهٔ پرو ۱۴٬۹۴۰٬۰۰۰ تومان است. با این جایزه ۲٬۹۸۸٬۰۰۰ تومان می‌پردازید.",
        },
        ai: {
          heading: "هوش مصنوعی صنعتی، داخل همین محصول",
          items: [
            { title: "پیش‌بینی خرابی", text: "سطح ریسک هر دستگاه و زمان احتمالی خرابی آن، پیش از توقف کار" },
            { title: "تشخیص ناهنجاری", text: "رفتار غیرعادی دستگاه را خودکار پیدا می‌کند و علت احتمالی را نشان می‌دهد" },
            { title: "تحلیل روند", text: "نشان می‌دهد هر سنجه به کدام سمت می‌رود و کجا فرصت بهبود هست" },
            { title: "دستیار هوش مصنوعی", text: "دربارهٔ داده‌های دستگاه‌هایتان بپرسید و پاسخ را همراه با نمودار بگیرید" },
          ],
        },
        whatHeading: "این جایزه چه ارزشی دارد؟",
        what:
          "با بسته‌های AIoT، زیرساخت هوشمند پاپلی را برای دستگاه‌های واقعی خود به کار می‌گیرید، همان محیطی که چالش را در آن انجام می‌دهید. با این جایزه، سه ماه هر بسته را با یک‌پنجم قیمت می‌خرید.",
        bullets: [
          "اتصال دستگاه‌ها با MQTT و HTTP",
          "داشبورد زنده، نمودار و قواعد هشدار، با هشدار پیامکی",
          "دستور کار برای پیگیری تعمیرات تا پایان",
          "به‌روزرسانی OTA دستگاه‌ها از راه دور",
          "نگهداری تاریخچهٔ داده‌ها، تا یک سال در بستهٔ پرو",
        ],
      },
      inference: {
        stage: "مرحلهٔ ۱۲۰ امتیاز",
        value: "50%",
        worth: { label: "قابل استفاده روی", amount: "همهٔ بسته‌ها", note: "هر تعداد بسته که در این سه ماه بخرید، نصف قیمت حساب می‌شود." },
        title: "تخفیف سه‌ماههٔ AI Inference",
        terms: "روی همهٔ بسته‌های AI Inference که تا سه ماه می‌خرید، بدون سقف تعداد برنده",
        whatHeading: "AI Inference چیست؟",
        what:
          "AI Inference سرویس مدل‌های هوش مصنوعی پاپلی است. با یک کلید API به مدل‌های مختلف هوش مصنوعی دسترسی دارید و هر کدام را که برای کارتان بهتر است انتخاب می‌کنید. با این جایزه، سه ماه همهٔ بسته‌ها را نصف قیمت می‌خرید.",
        bullets: [
          "مدل‌های مختلف متن، کد و امبدینگ در یک جا",
          "API سازگار با OpenAI، بدون تغییر در کد برنامه",
          "آزمایشگاه پنل برای امتحان و مقایسهٔ مدل‌ها",
        ],
      },
    },
    steps: {
      heading: "چالش چطور پیش می‌رود؟",
      items: [
        { title: "ورود به پنل", text: "با ایمیلی که در فرم ثبت کرده‌اید وارد پنل شوید و چالش را شروع کنید." },
        { title: "اتصال دستگاه", text: "یک ESP32 یا هر بردی را که MQTT می‌فرستد وصل کنید، یا یک دستگاه مجازی بسازید." },
        { title: "داشبورد و هشدار", text: "داده را در داشبورد ببینید، سنجهٔ دوم اضافه کنید و یک هشدار آزمایشی بسازید." },
      ],
    },
    paths: {
      start: "شروع چالش",
      heading: "برد دارید یا نه، می‌توانید شروع کنید",
      real: {
        title: "برد دارم",
        text: "ESP32 یا هر بردی که از طریق MQTT داده می‌فرستد. هر پنج مرحله امتیاز کامل می‌گیرد.",
        points: "تا ۱۲۰ امتیاز",
      },
      virtual: {
        title: "فعلاً برد ندارم",
        text: "در پنل یک دستگاه مجازی بسازید. پاپلی داده‌های آن را به جای شما می‌فرستد. بعداً با برد واقعی مرحله‌ها را تکرار کنید تا امتیاز کامل بگیرید.",
        points: "تا ۶۰ امتیاز",
      },
    },
    form: {
      heading: "درخواست دسترسی زودهنگام",
      description:
        "دسترسی زودهنگام برای متقاضیان منتخب است و از ۱ دی ۱۴۰۵ چالش برای همه باز می‌شود. اگر انتخاب شوید، لینک صفحهٔ چالش را به همین ایمیل می‌فرستیم.",
      name: "نام و نام خانوادگی",
      email: "ایمیل",
      device: "دستگاه شما",
      deviceOptions: [
        { value: "esp32", label: "ESP32" },
        { value: "other-board", label: "برد دیگر با MQTT" },
        { value: "no-board", label: "فعلاً برد ندارم" },
      ],
      goal: "هدف شما از شرکت در چالش",
      goalPlaceholder: "برای نمونه پایش دمای کارگاه یا پروژهٔ دانشگاهی",
      submit: "ارسال درخواست",
      sending: "در حال ارسال...",
      success: "درخواست شما ثبت شد. نتیجه را به ایمیلتان اطلاع می‌دهیم.",
      failure: "ارسال درخواست انجام نشد. لطفاً دوباره تلاش کنید.",
      invalidEmail: "لطفاً یک ایمیل معتبر وارد کنید.",
    },
    faq: {
      heading: "پرسش‌های متداول",
      items: [
        {
          q: "چه کسانی می‌توانند شرکت کنند؟",
          a: "هر کسی که حساب پاپلی دارد. تا ۱ دی ۱۴۰۵ دسترسی فقط برای متقاضیان منتخب فرم است و از ۱ دی برای همه باز می‌شود.",
        },
        {
          q: "برد ندارم. باز هم می‌توانم شرکت کنم؟",
          a: "بله. در پنل یک دستگاه مجازی بسازید. با دستگاه مجازی تا ۶۰ امتیاز می‌گیرید و با اضافه کردن برد واقعی می‌توانید به ۱۲۰ برسید.",
        },
        {
          q: "جایزه را چطور دریافت می‌کنم؟",
          a: "کد تخفیف در صفحهٔ چالش در پنل نمایش داده می‌شود. برای دریافت آن شماره موبایل تأییدشده لازم است و هر شماره یک بار جایزه می‌گیرد.",
        },
        {
          q: "امتیازها تا چه زمانی ثبت می‌شوند؟",
          a: "تا ۱۴ دی ۱۴۰۵. تخفیف ۸۰٪ بسته‌های AIoT و تخفیف ۵۰٪ AI Inference، هر کدام پس از دریافت کد سه ماه اعتبار دارد.",
        },
        {
          q: "تعداد برندگان محدود است؟",
          a: "خیر. هر کسی که به ۶۰ یا ۱۲۰ امتیاز برسد جایزهٔ همان مرحله را می‌گیرد.",
        },
        {
          q: "اگر در مرحله‌ای گیر کنم چه کنم؟",
          a: "هر مرحله در صفحهٔ چالش یک لینک «راهنما» به آموزش همان کار در docs.paapeli.com دارد. از همان صفحه هم می‌توانید مشکل را گزارش کنید.",
        },
      ],
    },
  },
  en: {
    hero: {
      eyebrow: "Paapeli challenge",
      title: "From your first data to a dashboard, with Paapeli",
      description:
        "See your device's data in Paapeli, build your own dashboard and complete the AIoT challenge step by step. Every step earns points, and points earn rewards.",
      primary: "Request early access",
      secondary: "What are the rewards?",
      badge80: "80% off AIoT packages for 3 months",
      badge50: "50% off AI Inference for 3 months",
    },
    nav: { label: "Jump to a section of this page", rewards: "Rewards", steps: "Steps", paths: "Your path", form: "Request access", faq: "FAQ" },
    demo: { metric: "Workshop temperature", sample: "Sample data", limit: "Alarm limit", alarm: "Temperature is over the limit", send: "Send a reading" },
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
          note: "Three months of the Pro package cost 14,940,000 Toman. With this reward you pay 2,988,000 Toman.",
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
          "Live dashboards, charts and alarm rules, with SMS alarms",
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
      heading: "How the challenge works",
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
        "شاهد بيانات جهازك في Paapeli، وابنِ لوحة معلوماتك، وأكمل تحدي AIoT خطوة بخطوة. كل خطوة تمنحك نقاطاً، والنقاط تمنحك الجوائز.",
      primary: "طلب الوصول المبكر",
      secondary: "ما الجوائز؟",
      badge80: "خصم ٨٠٪ على باقات AIoT لثلاثة أشهر",
      badge50: "خصم ٥٠٪ على AI Inference لثلاثة أشهر",
    },
    nav: { label: "الانتقال إلى أقسام الصفحة", rewards: "الجوائز", steps: "مراحل التحدي", paths: "مسارك", form: "طلب الوصول", faq: "الأسئلة الشائعة" },
    demo: { metric: "حرارة الورشة", sample: "بيانات نموذجية", limit: "حد الإنذار", alarm: "تجاوزت الحرارة الحد", send: "أرسل قراءة" },
    rewards: {
      more: "مزيد من التفاصيل",
      less: "إغلاق التفاصيل",
      heading: "جائزتان ومرحلتان",
      subheading: "تحصل على الجائزة الأولى عند ٦٠ نقطة وعلى الثانية عند ١٢٠ نقطة.",
      aiot: {
        stage: "مرحلة ٦٠ نقطة",
        value: "80%",
        title: "خصم على باقات AIoT",
        terms: "على أي باقة تختارها، لثلاثة أشهر متتالية",
        worth: {
          label: "بقيمة تصل إلى",
          amount: "١١٬٩٥٢٬٠٠٠ تومان",
          note: "ثلاثة أشهر من باقة Pro تكلّف ١٤٬٩٤٠٬٠٠٠ تومان. بهذه الجائزة تدفع ٢٬٩٨٨٬٠٠٠ تومان.",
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
          "لوحات معلومات حية ومخططات وقواعد إنذار مع إنذارات SMS",
          "أوامر عمل لمتابعة الإصلاحات حتى نهايتها",
          "تحديثات OTA للأجهزة عن بُعد",
          "الاحتفاظ بسجل البيانات حتى سنة في باقة Pro",
        ],
      },
      inference: {
        stage: "مرحلة ١٢٠ نقطة",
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
      heading: "كيف يسير التحدي؟",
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
        "الوصول المبكر للمتقدمين المختارين، ويُفتح التحدي للجميع في ٢٢ ديسمبر ٢٠٢٦. إذا اختيرت، نرسل رابط صفحة التحدي إلى هذا البريد.",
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
