import type { Language } from "@/lib/i18n/translations";

/* ------------------------------------------------------------------ */
/* Copy for /aiot-challenge, the AIoT "From sensor to dashboard"       */
/* campaign landing. One block per locale, same shape in each.         */
/* Dates (lib/challenge-dates.ts): the challenge runs one week, from   */
/* Saturday 5 Dey 1405 to Friday 11 Dey 1405 23:59 Tehran time. There  */
/* is no early access: before it opens the form takes reminders.       */
/* ------------------------------------------------------------------ */

export type ChallengeCopy = {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    /** When the challenge runs, under the eyebrow. */
    dates: string;
    /** The main button, by phase: remind me, start, or closed. */
    primary: { before: string; live: string; ended: string };
    secondary: string;
    /** Shown beside the reminder form. */
    badge80: string;
    badge50: string;
  };
  /** The strip under the hero: a quick way to each section. */
  nav: { label: string; rewards: string; contest: string; steps: string; paths: string; form: string; faq: string };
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
  /** The dashboard contest: one winner, a 500 mg gold bar. */
  contest: {
    eyebrow: string;
    heading: string;
    text: string;
    rules: string[];
    link: string;
    linkPlaceholder: string;
    linkHint: string;
    email: string;
    submit: string;
    opensOn: string;
    closed: string;
    success: string;
    invalidLink: string;
  };
  steps: { heading: string; items: { title: string; text: string }[] };
  paths: {
    /** Before 5 Dey the path buttons open the setup guide. */
    prepare: string;
    start: string;
    heading: string;
    real: { title: string; text: string; points: string };
    virtual: { title: string; text: string; points: string };
  };
  form: {
    heading: string;
    description: string;
    /** In place of the form once the challenge is open, and after it. */
    live: { heading: string; text: string; button: string };
    ended: { heading: string; text: string };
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
      dates: "شنبه ۵ تا جمعه ۱۱ دی ۱۴۰۵",
      primary: { before: "یادآوری شروع چالش", live: "شروع چالش", ended: "چالش به پایان رسید" },
      secondary: "مشاهدهٔ جوایز",
      badge80: "۸۰٪ تخفیف سه‌ماههٔ بسته‌های AIoT",
      badge50: "۵۰٪ تخفیف سه‌ماههٔ AI Inference",
    },
    nav: { label: "دسترسی سریع به بخش‌های صفحه", rewards: "جوایز", contest: "مسابقهٔ داشبورد", steps: "مراحل چالش", paths: "مسیر شما", form: "یادآوری", faq: "پرسش‌های متداول" },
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
        terms: "روی بستهٔ ماهانه‌ای که انتخاب کنید، هر ماه یک خرید، تا سه ماه",
        worth: {
          label: "به ارزش حداکثر",
          amount: "۱۱٬۹۵۲٬۰۰۰ تومان",
          note: "سه ماه بستهٔ پریمیوم محصول AIoT ۱۴٬۹۴۰٬۰۰۰ تومان است که با این جایزه شما تنها ۲٬۹۸۸٬۰۰۰ تومان می‌پردازید.",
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
          "با بسته‌های AIoT می‌توانید زیرساخت هوشمند پاپلی، یعنی همان محیطی را که چالش در آن انجام می‌شود، برای دستگاه‌های واقعی خود به کار بگیرید. با این جایزه، تا سه ماه هر ماه بستهٔ ماهانهٔ خود را با یک‌پنجم قیمت می‌خرید.",
        bullets: [
          "اتصال دستگاه‌ها از طریق MQTT و HTTP",
          "داشبورد زنده، نمودار و قوانین هشدار با اطلاع‌رسانی از طریق ایمیل، پیامک و پنل",
          "دستور کار برای پیگیری تعمیرات از ابتدا تا پایان",
          "به‌روزرسانی دستگاه‌ها از راه دور (OTA)",
          "نگهداری تاریخچهٔ داده‌ها، تا یک سال در بستهٔ پریمیوم",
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
        { title: "ورود به پنل", text: "از شنبه ۵ دی وارد پنل شوید یا حساب بسازید و چالش را آغاز کنید." },
        { title: "اتصال دستگاه", text: "یک ESP32 یا هر برد دیگری را که از MQTT پشتیبانی می‌کند وصل کنید یا یک دستگاه مجازی بسازید." },
        { title: "داشبورد و هشدار", text: "داده‌ها را روی داشبورد ببینید، سنجهٔ دوم را اضافه کنید و یک هشدار آزمایشی بسازید." },
      ],
    },
    contest: {
      eyebrow: "جایزهٔ ویژه",
      heading: "زیباترین داشبورد، یک میلی‌گلد ۵۰۰ میلی‌گرمی",
      text: "اگر به ۶۰ امتیاز رسیدید، لینک اشتراک داشبوردتان را برای ما بفرستید. به زیباترین داشبورد چالش یک میلی‌گلد ۵۰۰ میلی‌گرمی هدیه می‌دهیم.",
      rules: [
        "شرط شرکت: رسیدن به دست‌کم ۶۰ امتیاز در چالش",
        "ارسال: لینک اشتراک داشبورد، از همین صفحه، تا جمعه ۱۱ دی ساعت ۲۳:۵۹ به وقت تهران",
        "داوری: تیم پاپلی، بر پایهٔ واقعی بودن داده‌ها، کاربردی بودن، خوانایی و ظاهر داشبورد",
        "یک برنده، که پس از پایان چالش اعلام می‌شود",
      ],
      link: "لینک اشتراک داشبورد",
      linkPlaceholder: "https://panel.paapeli.com/shared/...",
      linkHint: "در صفحهٔ داشبورد، از دکمهٔ اشتراک‌گذاری یک لینک بسازید و آن را اینجا بگذارید.",
      email: "ایمیل حساب پاپلی",
      submit: "ارسال داشبورد",
      opensOn: "ارسال داشبورد از شنبه ۵ دی، همراه با شروع چالش، باز می‌شود.",
      closed: "مهلت ارسال داشبورد به پایان رسیده است.",
      success: "داشبورد شما ثبت شد. نتیجه پس از پایان چالش اعلام می‌شود.",
      invalidLink: "لطفاً لینک اشتراک داشبورد را وارد کنید.",
    },
    paths: {
      prepare: "از همین حالا آماده شوید",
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
      heading: "وقتی چالش شروع شد، خبرتان می‌کنیم",
      description:
        "چالش شنبه ۵ دی ۱۴۰۵ شروع می‌شود و یک هفته، تا جمعه ۱۱ دی، ادامه دارد. ایمیل خود را بگذارید تا روز شروع لینک چالش را برایتان بفرستیم. تا آن روز می‌توانید حساب بسازید و دستگاه خود را آماده کنید.",
      live: {
        heading: "چالش شروع شده است",
        text: "تا جمعه ۱۱ دی ساعت ۲۳:۵۹ به وقت تهران فرصت دارید امتیازها را جمع کنید. وارد پنل شوید و از صفحهٔ چالش شروع کنید.",
        button: "ورود به پنل و شروع چالش",
      },
      ended: {
        heading: "چالش به پایان رسید",
        text: "از همهٔ شرکت‌کنندگان سپاسگزاریم. کدهای تخفیف در صفحهٔ چالش در پنل باقی می‌مانند و برندهٔ مسابقهٔ داشبورد به‌زودی اعلام می‌شود.",
      },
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
      submit: "یادآوری را فعال کن",
      sending: "در حال ارسال...",
      success: "ثبت شد. شنبه ۵ دی لینک شروع چالش را به همین ایمیل می‌فرستیم.",
      failure: "ارسال انجام نشد. لطفاً دوباره تلاش کنید.",
      invalidEmail: "لطفاً یک ایمیل معتبر وارد کنید.",
    },
    faq: {
      heading: "پرسش‌های متداول",
      items: [
        {
          q: "چالش چه زمانی برگزار می‌شود و چه کسانی می‌توانند شرکت کنند؟",
          a: "از شنبه ۵ دی تا جمعه ۱۱ دی ۱۴۰۵ ساعت ۲۳:۵۹ به وقت تهران. همهٔ کسانی که در پاپلی حساب دارند یا حساب می‌سازند می‌توانند شرکت کنند.",
        },
        {
          q: "می‌توانم از الان آماده شوم؟",
          a: "بله. حساب بسازید و دستگاه خود را وصل کنید. امتیازها از ۵ دی شمرده می‌شوند و کارهایی که پیش از آن انجام دهید امتیاز ندارند، اما در هفتهٔ چالش سریع‌تر به امتیاز کامل می‌رسید.",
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
          q: "کدهای تخفیف چگونه استفاده می‌شوند؟",
          a: "کد ۸۰٪ برای بسته‌های ماهانهٔ AIoT است: همان فضای کاری تا سه ماه، هر ماه یک بار و حداکثر سه بار، با آن بسته می‌خرد. کد ۵۰٪ تا سه ماه روی همهٔ خریدهای AI Inference همان فضای کاری اعمال می‌شود. اعتبار هر دو از زمان دریافت کد شمرده می‌شود.",
        },
        {
          q: "آیا تعداد برندگان محدود است؟",
          a: "جایزه‌های ۶۰ و ۱۲۰ امتیازی سقف ندارند و هر کس به آن امتیاز برسد جایزه را می‌گیرد. مسابقهٔ زیباترین داشبورد یک برنده دارد.",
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
      dates: "Saturday 26 December 2026 to Friday 1 January 2027",
      primary: { before: "Remind me when it starts", live: "Start the challenge", ended: "The challenge has ended" },
      secondary: "See the rewards",
      badge80: "80% off AIoT packages for 3 months",
      badge50: "50% off AI Inference for 3 months",
    },
    nav: { label: "Jump to a section of this page", rewards: "Rewards", contest: "Dashboard contest", steps: "Steps", paths: "Your path", form: "Reminder", faq: "FAQ" },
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
        terms: "On the monthly package you choose, one purchase a month, for up to three months",
        worth: {
          label: "Worth up to",
          amount: "11,952,000 Toman",
          note: "Three months of the AIoT Premium package cost 14,940,000 Toman. With this reward you pay only 2,988,000 Toman.",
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
          "AIoT packages put Paapeli Smart Infrastructure, the same place you complete the challenge in, to work for your real devices. With this reward you buy your monthly package at a fifth of its price, once a month, for up to three months.",
        bullets: [
          "Connect devices over MQTT and HTTP",
          "Live dashboards, charts and alarm rules, with notifications by email, SMS and in the panel",
          "Work orders to follow repairs through to the end",
          "Over-the-air device updates",
          "Data history, up to one year in the Premium package",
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
        { title: "Sign in", text: "From 26 December, sign in to the panel or create an account and start the challenge." },
        { title: "Connect a device", text: "Connect an ESP32 or any board that sends MQTT, or create a virtual device." },
        { title: "Dashboard and alarm", text: "See the data on a dashboard, add a second metric and set up a test alarm." },
      ],
    },
    contest: {
      eyebrow: "Special prize",
      heading: "The best-looking dashboard wins a 500 mg gold bar",
      text: "Once you reach 60 points, send us the share link of your dashboard. The best-looking dashboard of the challenge wins a 500 mg gold bar.",
      rules: [
        "Who can enter: anyone with at least 60 points in the challenge",
        "How: send your dashboard's share link on this page by Friday 1 January 2027, 23:59 Tehran time",
        "Judged by the Paapeli team on real data, usefulness, readability and looks",
        "One winner, announced after the challenge ends",
      ],
      link: "Dashboard share link",
      linkPlaceholder: "https://panel.paapeli.com/shared/...",
      linkHint: "On your dashboard, use the Share button to create a link and paste it here.",
      email: "Your Paapeli account email",
      submit: "Send my dashboard",
      opensOn: "Dashboard entries open on 26 December 2026, with the challenge.",
      closed: "Dashboard entries are closed.",
      success: "Your dashboard has been entered. The winner is announced after the challenge ends.",
      invalidLink: "Please enter your dashboard's share link.",
    },
    paths: {
      prepare: "Get ready now",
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
      heading: "We'll tell you when it starts",
      description:
        "The challenge starts on Saturday 26 December 2026 and runs for one week, until Friday 1 January 2027. Leave your email and we'll send you the link on the day. Until then you can create an account and get your device ready.",
      live: {
        heading: "The challenge is on",
        text: "You have until Friday 1 January 2027, 23:59 Tehran time, to collect your points. Sign in to the panel and start from the challenge page.",
        button: "Sign in and start",
      },
      ended: {
        heading: "The challenge has ended",
        text: "Thank you to everyone who took part. Your discount codes stay on the challenge page in the panel, and the dashboard contest winner is announced soon.",
      },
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
      submit: "Remind me",
      sending: "Sending...",
      success: "Done. We'll email you the challenge link on 26 December.",
      failure: "It could not be sent. Please try again.",
      invalidEmail: "Please enter a valid email address.",
    },
    faq: {
      heading: "Frequently asked questions",
      items: [
        {
          q: "When is it, and who can take part?",
          a: "From Saturday 26 December 2026 to Friday 1 January 2027, 23:59 Tehran time. Anyone with a Paapeli account, or who creates one, can take part.",
        },
        {
          q: "Can I get ready before it starts?",
          a: "Yes. Create an account and connect your device. Points count from 26 December, so what you do before then earns none, but you will reach full points sooner during the week.",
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
          q: "How are the discount codes used?",
          a: "The 80% code is for monthly AIoT packages: the same workspace can buy with it once a month, up to three times, within three months. The 50% code applies to every AI Inference purchase of the same workspace for three months. Both count from when you receive the code.",
        },
        {
          q: "Is the number of winners limited?",
          a: "The 60 and 120 point rewards have no limit: everyone who reaches those points gets them. The dashboard contest has one winner.",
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
      dates: "من السبت ٢٦ ديسمبر ٢٠٢٦ إلى الجمعة ١ يناير ٢٠٢٧",
      primary: { before: "ذكّرني عند البدء", live: "ابدأ التحدي", ended: "انتهى التحدي" },
      secondary: "عرض الجوائز",
      badge80: "خصم ٨٠٪ على باقات AIoT لثلاثة أشهر",
      badge50: "خصم ٥٠٪ على AI Inference لثلاثة أشهر",
    },
    nav: { label: "الانتقال إلى أقسام الصفحة", rewards: "الجوائز", contest: "مسابقة لوحة المعلومات", steps: "مراحل التحدي", paths: "مسارك", form: "التذكير", faq: "الأسئلة الشائعة" },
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
        terms: "على الباقة الشهرية التي تختارها، شراء واحد كل شهر، حتى ثلاثة أشهر",
        worth: {
          label: "بقيمة تصل إلى",
          amount: "١١٬٩٥٢٬٠٠٠ تومان",
          note: "تكلّف باقة بريميوم لمنتج AIoT ١٤٬٩٤٠٬٠٠٠ تومان لثلاثة أشهر، وبهذه الجائزة تدفع ٢٬٩٨٨٬٠٠٠ تومان فقط.",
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
          "تتيح لك باقات AIoT استخدام البنية التحتية الذكية من Paapeli مع أجهزتك الحقيقية، وهي البيئة نفسها التي تُنجز فيها التحدي. بهذه الجائزة تشتري باقتك الشهرية بخُمس سعرها، مرة كل شهر، حتى ثلاثة أشهر.",
        bullets: [
          "ربط الأجهزة عبر MQTT وHTTP",
          "لوحات معلومات حية ومخططات وقواعد إنذار مع إشعارات عبر البريد وSMS واللوحة",
          "أوامر عمل لمتابعة الإصلاحات حتى نهايتها",
          "تحديثات OTA للأجهزة عن بُعد",
          "الاحتفاظ بسجل البيانات حتى سنة في باقة بريميوم",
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
        { title: "تسجيل الدخول", text: "من ٢٦ ديسمبر، سجّل الدخول إلى اللوحة أو أنشئ حساباً وابدأ التحدي." },
        { title: "ربط جهاز", text: "اربط ESP32 أو أي لوحة ترسل عبر MQTT، أو أنشئ جهازاً افتراضياً." },
        { title: "لوحة معلومات وإنذار", text: "شاهد البيانات في لوحة معلومات، وأضف مقياساً ثانياً، وأنشئ إنذاراً تجريبياً." },
      ],
    },
    contest: {
      eyebrow: "جائزة خاصة",
      heading: "أجمل لوحة معلومات تفوز بسبيكة ذهب ٥٠٠ ملغ",
      text: "عندما تصل إلى ٦٠ نقطة، أرسل لنا رابط مشاركة لوحة معلوماتك. أجمل لوحة معلومات في التحدي تفوز بسبيكة ذهب وزنها ٥٠٠ ملغ.",
      rules: [
        "شرط المشاركة: الوصول إلى ٦٠ نقطة على الأقل في التحدي",
        "الإرسال: رابط مشاركة لوحة المعلومات من هذه الصفحة حتى الجمعة ١ يناير ٢٠٢٧ الساعة ٢٣:٥٩ بتوقيت طهران",
        "التحكيم: فريق Paapeli، على أساس واقعية البيانات وفائدتها ووضوحها ومظهر اللوحة",
        "فائز واحد يُعلن بعد انتهاء التحدي",
      ],
      link: "رابط مشاركة لوحة المعلومات",
      linkPlaceholder: "https://panel.paapeli.com/shared/...",
      linkHint: "في صفحة لوحة المعلومات، أنشئ رابطاً من زر المشاركة والصقه هنا.",
      email: "بريد حسابك في Paapeli",
      submit: "أرسل لوحتي",
      opensOn: "يُفتح إرسال لوحات المعلومات في ٢٦ ديسمبر ٢٠٢٦ مع بدء التحدي.",
      closed: "انتهت مهلة إرسال لوحات المعلومات.",
      success: "تم تسجيل لوحة معلوماتك. يُعلن الفائز بعد انتهاء التحدي.",
      invalidLink: "يرجى إدخال رابط مشاركة لوحة المعلومات.",
    },
    paths: {
      prepare: "استعد من الآن",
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
      heading: "سنخبرك عندما يبدأ",
      description:
        "يبدأ التحدي يوم السبت ٢٦ ديسمبر ٢٠٢٦ ويستمر أسبوعاً حتى الجمعة ١ يناير ٢٠٢٧. اترك بريدك وسنرسل لك الرابط في يوم البدء. وحتى ذلك الحين يمكنك إنشاء حساب وتجهيز جهازك.",
      live: {
        heading: "بدأ التحدي",
        text: "أمامك حتى الجمعة ١ يناير ٢٠٢٧ الساعة ٢٣:٥٩ بتوقيت طهران لجمع النقاط. سجّل الدخول إلى اللوحة وابدأ من صفحة التحدي.",
        button: "سجّل الدخول وابدأ",
      },
      ended: {
        heading: "انتهى التحدي",
        text: "شكراً لكل من شارك. تبقى رموز الخصم في صفحة التحدي في اللوحة، ويُعلن الفائز في مسابقة لوحة المعلومات قريباً.",
      },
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
      submit: "ذكّرني",
      sending: "جارٍ الإرسال...",
      success: "تم. سنرسل رابط التحدي إلى بريدك يوم ٢٦ ديسمبر.",
      failure: "تعذّر الإرسال. يرجى المحاولة مرة أخرى.",
      invalidEmail: "يرجى إدخال بريد إلكتروني صالح.",
    },
    faq: {
      heading: "الأسئلة الشائعة",
      items: [
        {
          q: "متى يقام التحدي ومن يمكنه المشاركة؟",
          a: "من السبت ٢٦ ديسمبر ٢٠٢٦ إلى الجمعة ١ يناير ٢٠٢٧ الساعة ٢٣:٥٩ بتوقيت طهران. يمكن لكل من لديه حساب في Paapeli أو ينشئ حساباً أن يشارك.",
        },
        {
          q: "هل يمكنني الاستعداد قبل البدء؟",
          a: "نعم. أنشئ حساباً واربط جهازك. تُحتسب النقاط من ٢٦ ديسمبر، فلا تُحتسب لما تفعله قبل ذلك، لكنك ستصل إلى النقاط الكاملة أسرع خلال الأسبوع.",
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
          q: "كيف تُستخدم رموز الخصم؟",
          a: "رمز ٨٠٪ مخصص لباقات AIoT الشهرية: يمكن لمساحة العمل نفسها الشراء به مرة كل شهر، حتى ثلاث مرات، خلال ثلاثة أشهر. ورمز ٥٠٪ يُطبَّق على كل مشتريات AI Inference لمساحة العمل نفسها لثلاثة أشهر. وتبدأ صلاحية كليهما من وقت استلام الرمز.",
        },
        {
          q: "هل عدد الفائزين محدود؟",
          a: "جائزتا ٦٠ و١٢٠ نقطة بلا حد، ويحصل عليهما كل من يصل إلى تلك النقاط. أما مسابقة لوحة المعلومات فلها فائز واحد.",
        },
        {
          q: "ماذا لو توقفت عند خطوة؟",
          a: "لكل خطوة في صفحة التحدي رابط «الدليل» إلى شرح تلك المهمة في docs.paapeli.com. ويمكنك أيضاً الإبلاغ عن مشكلة من الصفحة نفسها.",
        },
      ],
    },
  },
};
