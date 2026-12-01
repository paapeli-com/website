import { useAppLanguage, type AppLanguage } from "@/shared/i18n/appLanguage";

/* The challenge's own strings, keyed by their English source like the
   shell's table: a missing entry falls back to readable English. */

const fa: Record<string, string> = {
  "Paapeli challenge": "چالش پاپلی",
  "From sensor to dashboard": "از سنسور تا داشبورد",
  Challenge: "چالش",
  "{points} of {max} points": "{points} از {max} امتیاز",
  "Workspace: {name}": "فضای کاری: {name}",
  "Continue the challenge": "ادامه چالش",
  "Start the challenge": "شروع چالش",
  View: "مشاهده",
  "Next step: {step}": "قدم بعدی: {step}",
  Close: "بستن",
  "Send your device's data, build a dashboard and complete the AIoT challenge step by step.":
    "داده دستگاهت را بفرست، داشبورد خودت را بساز و چالش AIoT را مرحله‌به‌مرحله کامل کن.",
  "Your rewards": "جایزه‌هایت",
  "80% off the AIoT Basic package": "٪۸۰ تخفیف بسته پایه AIoT",
  "50% off AI Inference for 3 months": "٪۵۰ تخفیف سه‌ماههٔ محصول AI Inference",
  "At 60 points. Your first purchase, usable for 14 days.": "در ۶۰ امتیاز. روی اولین خرید، با ۱۴ روز مهلت.",
  "At 120 points. Every AI Inference purchase for 3 months, no cap on winners.":
    "در ۱۲۰ امتیاز. همه خریدهای AI Inference تا ۳ ماه، بدون سقف تعداد برنده.",
  "I have a real device": "دستگاه واقعی دارم",
  "Connect an ESP32 or any board over MQTT. Reaches 120 points.": "یک ESP32 یا هر برد دیگری را با MQTT وصل کن. تا ۱۲۰ امتیاز.",
  "Start with a virtual device": "با دستگاه مجازی شروع کن",
  "No board yet? The panel sends data for you. Up to 60 points.": "برد نداری؟ پنل برایت داده می‌فرستد. تا ۶۰ امتیاز.",
  "First data": "اولین داده",
  "Build a dashboard": "ساخت داشبورد",
  "Data on another day": "داده در روز دیگر",
  "Second metric": "سنجه دوم",
  "Test alarm": "هشدار آزمایشی",
  "A device in this workspace sends its first message.": "یک دستگاه در این فضای کاری اولین پیامش را می‌فرستد.",
  "A dashboard shows a chart of that device's data.": "یک داشبورد نمودار داده همان دستگاه را نشان می‌دهد.",
  "Data arrives on a different day, Tehran time.": "داده در یک روز دیگر به وقت تهران می‌رسد.",
  "The dashboard shows two different fields, like temperature and humidity.":
    "داشبورد دو فیلد متمایز، مثل دما و رطوبت، را نشان می‌دهد.",
  "An alarm fires for the device in the panel.": "یک هشدار برای همان دستگاه در پنل ثبت می‌شود.",
  "+{points}": "+{points}",
  "{points} with a virtual device": "{points} با دستگاه مجازی",
  Done: "انجام شد",
  "Done with a virtual device": "با دستگاه مجازی انجام شد",
  Next: "قدم بعدی",
  Open: "باز کردن",
  "Come back tomorrow": "فردا برگرد",
  "With a virtual device you can reach 60 points. Connect a real device to reach 120; steps you redo with it are upgraded.":
    "با دستگاه مجازی تا ۶۰ امتیاز می‌رسی. برای ۱۲۰ یک دستگاه واقعی وصل کن؛ مرحله‌هایی که با آن تکرار کنی ارتقا پیدا می‌کنند.",
  "Reach {points} points": "به {points} امتیاز برس",
  "Get the code": "دریافت کد",
  "Verify your phone number": "تأیید شماره موبایل",
  "A verified phone number is needed for the code. One code per phone number.":
    "برای دریافت کد شماره موبایل تأییدشده لازم است. هر شماره یک کد.",
  "Buy the Basic package": "خرید بسته پایه",
  "Valid until {date}": "معتبر تا {date}",
  "Your code is saved. It becomes usable when AI Inference packages go on sale, and lasts 3 months from then.":
    "کدت ثبت شد. با شروع فروش بسته‌های AI Inference فعال می‌شود و از همان روز سه ماه اعتبار دارد.",
  "You completed the challenge!": "چالش را کامل کردی!",
  "From the first message to a dashboard and an alarm, you built it all in your own workspace.":
    "از اولین پیام تا داشبورد و هشدار، همه را در فضای کاری خودت ساختی.",
  "Device: {name}": "دستگاه: {name}",
  "View dashboard": "مشاهده داشبورد",
  "Early access is for invited people only": "دسترسی زودهنگام فقط برای دعوت‌شده‌هاست",
  "The challenge opens to everyone on 1 Dey. We'll email you when it does.":
    "چالش از ۱ دی برای همه باز می‌شود. همان روز به ایمیلت خبر می‌دهیم.",
  "Report a problem": "گزارش مشکل",
  "Request a feature": "درخواست قابلیت",
  "Thanks, we've received it.": "ممنون، دریافت شد.",
  "Coming soon.": "به‌زودی.",
  "Preview data": "داده نمونه",
  "Staging only: the campaign service isn't connected yet. Pick a state to preview.":
    "فقط روی استیج: سرویس کمپین هنوز وصل نیست. یک وضعیت را برای پیش‌نمایش انتخاب کن.",
  "Not started": "شروع نشده",
  "Not invited": "دعوت‌نشده",
  "0 points": "۰ امتیاز",
  "30 points": "۳۰ امتیاز",
  "60 points": "۶۰ امتیاز",
  "60, virtual only": "۶۰، فقط مجازی",
  "120 points": "۱۲۰ امتیاز",
  "Code received": "کد دریافت شد",
  // Rewards reached, virtual upgrade, points labels
  "{points} points": "{points} امتیاز",
  "Congratulations! You have won 80% off the AIoT product's Basic package.": "تبریک! شما برندهٔ ٪۸۰ تخفیف روی بستهٔ پایهٔ محصول AIoT شدید.",
  "Congratulations! You have won 50% off AI Inference for 3 months.": "تبریک! شما برندهٔ ٪۵۰ تخفیف سه‌ماههٔ محصول AI Inference شدید.",
  "Verify your mobile number to receive the code.": "برای دریافت کد، شماره موبایل خود را تأیید کنید.",
  "All five steps are done with a virtual device, at half points. Add a real device and redo them with it: each step you redo earns its full points, up to 120.": "هر پنج قدم با دستگاه مجازی و با نیمی از امتیاز انجام شده‌اند. یک دستگاه واقعی اضافه کنید و قدم‌ها را با آن تکرار کنید: هر قدمی که تکرار کنید امتیاز کامل می‌گیرد، تا ۱۲۰.",
  "Add a real device": "افزودن دستگاه واقعی",
  "+{points} more with a real device": "+{points} امتیاز بیشتر با دستگاه واقعی",

  // Reward stages and codes
  "{points}-point stage": "مرحلهٔ {points} امتیازی",
  "Reach 60 points and buy your first AIoT Basic package at 80% off. The code is yours for 14 days.": "به ۶۰ امتیاز برسید و اولین بستهٔ پایهٔ AIoT را با ۸۰٪ تخفیف بخرید. کد تا ۱۴ روز برای شماست.",
  "Finish all five steps with a real device and every AI Inference package you buy for three months is half price.": "هر پنج مرحله را با دستگاه واقعی کامل کنید تا هر بستهٔ AI Inference که سه ماه آینده می‌خرید نصف قیمت باشد.",
  "Your discount code": "کد تخفیف شما",
  "Copy": "کپی",
  "Code copied.": "کد کپی شد.",
  "Copy it by hand: the browser did not allow copying.": "مرورگر اجازهٔ کپی نداد. کد را دستی کپی کنید.",

  // Step guides
  "Guide": "راهنما",

  // Step points
  "{points} points with a real device": "{points} امتیاز با دستگاه واقعی",
  "{points} points with a virtual device": "{points} امتیاز با دستگاه مجازی",

};

const ar: Record<string, string> = {
  "Paapeli challenge": "تحدي بابلي",
  "From sensor to dashboard": "من المستشعر إلى لوحة المعلومات",
  Challenge: "التحدي",
  "{points} of {max} points": "{points} من {max} نقطة",
  "Workspace: {name}": "مساحة العمل: {name}",
  "Continue the challenge": "متابعة التحدي",
  "Start the challenge": "ابدأ التحدي",
  View: "عرض",
  "Next step: {step}": "الخطوة التالية: {step}",
  Close: "إغلاق",
  "Send your device's data, build a dashboard and complete the AIoT challenge step by step.":
    "أرسل بيانات جهازك، وابنِ لوحة معلوماتك، وأكمل تحدي AIoT خطوة بخطوة.",
  "Your rewards": "جوائزك",
  "80% off the AIoT Basic package": "خصم ٨٠٪ على باقة AIoT الأساسية",
  "50% off AI Inference for 3 months": "خصم ٥٠٪ على منتج AI Inference لمدة ٣ أشهر",
  "At 60 points. Your first purchase, usable for 14 days.": "عند ٦٠ نقطة. على أول شراء، صالح لمدة ١٤ يوماً.",
  "At 120 points. Every AI Inference purchase for 3 months, no cap on winners.":
    "عند ١٢٠ نقطة. كل مشتريات AI Inference لمدة ٣ أشهر، دون حد لعدد الفائزين.",
  "I have a real device": "لدي جهاز حقيقي",
  "Connect an ESP32 or any board over MQTT. Reaches 120 points.": "صِل ESP32 أو أي لوحة عبر MQTT. حتى ١٢٠ نقطة.",
  "Start with a virtual device": "ابدأ بجهاز افتراضي",
  "No board yet? The panel sends data for you. Up to 60 points.": "ليس لديك لوحة؟ ترسل اللوحة البيانات نيابة عنك. حتى ٦٠ نقطة.",
  "First data": "أول بيانات",
  "Build a dashboard": "بناء لوحة معلومات",
  "Data on another day": "بيانات في يوم آخر",
  "Second metric": "مقياس ثانٍ",
  "Test alarm": "إنذار تجريبي",
  "A device in this workspace sends its first message.": "يرسل جهاز في مساحة العمل هذه أول رسالة له.",
  "A dashboard shows a chart of that device's data.": "تعرض لوحة معلومات مخططاً لبيانات ذلك الجهاز.",
  "Data arrives on a different day, Tehran time.": "تصل البيانات في يوم مختلف بتوقيت طهران.",
  "The dashboard shows two different fields, like temperature and humidity.":
    "تعرض لوحة المعلومات حقلين مختلفين، مثل الحرارة والرطوبة.",
  "An alarm fires for the device in the panel.": "يُسجَّل إنذار للجهاز في اللوحة.",
  "+{points}": "+{points}",
  "{points} with a virtual device": "{points} بجهاز افتراضي",
  Done: "تم",
  "Done with a virtual device": "تم بجهاز افتراضي",
  Next: "التالي",
  Open: "فتح",
  "Come back tomorrow": "عد غداً",
  "With a virtual device you can reach 60 points. Connect a real device to reach 120; steps you redo with it are upgraded.":
    "بالجهاز الافتراضي تصل إلى ٦٠ نقطة. صِل جهازاً حقيقياً للوصول إلى ١٢٠؛ تُرقّى الخطوات التي تعيدها به.",
  "Reach {points} points": "اوصل إلى {points} نقطة",
  "Get the code": "احصل على الرمز",
  "Verify your phone number": "تأكيد رقم الجوال",
  "A verified phone number is needed for the code. One code per phone number.":
    "يلزم رقم جوال مؤكد للحصول على الرمز. رمز واحد لكل رقم.",
  "Buy the Basic package": "شراء الباقة الأساسية",
  "Valid until {date}": "صالح حتى {date}",
  "Your code is saved. It becomes usable when AI Inference packages go on sale, and lasts 3 months from then.":
    "تم حفظ رمزك. يصبح صالحاً عند بدء بيع باقات AI Inference ويستمر ٣ أشهر من ذلك اليوم.",
  "You completed the challenge!": "أكملت التحدي!",
  "From the first message to a dashboard and an alarm, you built it all in your own workspace.":
    "من أول رسالة إلى لوحة المعلومات والإنذار، بنيت كل شيء في مساحة عملك.",
  "Device: {name}": "الجهاز: {name}",
  "View dashboard": "عرض لوحة المعلومات",
  "Early access is for invited people only": "الوصول المبكر للمدعوين فقط",
  "The challenge opens to everyone on 1 Dey. We'll email you when it does.":
    "يُفتح التحدي للجميع في ١ دي. سنراسلك عبر البريد حينها.",
  "Report a problem": "الإبلاغ عن مشكلة",
  "Request a feature": "طلب ميزة",
  "Thanks, we've received it.": "شكراً، تم الاستلام.",
  "Coming soon.": "قريباً.",
  "Preview data": "بيانات تجريبية",
  "Staging only: the campaign service isn't connected yet. Pick a state to preview.":
    "على بيئة الاختبار فقط: خدمة الحملة غير متصلة بعد. اختر حالة للمعاينة.",
  "Not started": "لم يبدأ",
  "Not invited": "غير مدعو",
  "0 points": "٠ نقطة",
  "30 points": "٣٠ نقطة",
  "60 points": "٦٠ نقطة",
  "60, virtual only": "٦٠، افتراضي فقط",
  "120 points": "١٢٠ نقطة",
  "Code received": "تم استلام الرمز",
  // Rewards reached, virtual upgrade, points labels
  "{points} points": "{points} نقطة",
  "Congratulations! You have won 80% off the AIoT product's Basic package.": "تهانينا! لقد ربحت خصم ٪٨٠ على الباقة الأساسية لمنتج AIoT.",
  "Congratulations! You have won 50% off AI Inference for 3 months.": "تهانينا! لقد ربحت خصم ٪٥٠ على AI Inference لمدة ٣ أشهر.",
  "Verify your mobile number to receive the code.": "أكّد رقم جوالك لتحصل على الرمز.",
  "All five steps are done with a virtual device, at half points. Add a real device and redo them with it: each step you redo earns its full points, up to 120.": "أُنجزت الخطوات الخمس بجهاز افتراضي وبنصف النقاط. أضف جهازاً حقيقياً وكرّر الخطوات به: كل خطوة تكرّرها تحصل على نقاطها كاملة، حتى ١٢٠.",
  "Add a real device": "إضافة جهاز حقيقي",
  "+{points} more with a real device": "+{points} نقطة إضافية بجهاز حقيقي",

  // Reward stages and codes
  "{points}-point stage": "مرحلة {points} نقطة",
  "Reach 60 points and buy your first AIoT Basic package at 80% off. The code is yours for 14 days.": "اجمع ٦٠ نقطة واشترِ أول باقة أساسية من AIoT بخصم ٨٠٪. الرمز لك لمدة ١٤ يوماً.",
  "Finish all five steps with a real device and every AI Inference package you buy for three months is half price.": "أكمل الخطوات الخمس بجهاز حقيقي لتشتري كل باقات AI Inference بنصف السعر طوال ثلاثة أشهر.",
  "Your discount code": "رمز الخصم",
  "Copy": "نسخ",
  "Code copied.": "تم نسخ الرمز.",
  "Copy it by hand: the browser did not allow copying.": "لم يسمح المتصفح بالنسخ. انسخ الرمز يدوياً.",

  // Step guides
  "Guide": "الدليل",

  // Step points
  "{points} points with a real device": "{points} نقطة بجهاز حقيقي",
  "{points} points with a virtual device": "{points} نقطة بجهاز افتراضي",

};

const dictionaries: Record<AppLanguage, Record<string, string>> = { en: {}, fa, ar };

export function useChallengeT() {
  const language = useAppLanguage();
  return (text: string, vars?: Record<string, string | number>) => {
    let out = dictionaries[language][text] ?? text;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
    return out;
  };
}
