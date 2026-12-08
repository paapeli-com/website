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
  "80% off AIoT packages for 3 months": "۸۰٪ تخفیف سه‌ماههٔ بسته‌های AIoT",
  "50% off AI Inference for 3 months": "٪۵۰ تخفیف سه‌ماههٔ محصول AI Inference",
  "Worth up to 11,952,000 Toman: three months of the Pro package.": "ارزش تا ۱۱٬۹۵۲٬۰۰۰ تومان، برای سه ماه بستهٔ پرو.",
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
  "Choose an AIoT package": "انتخاب بستهٔ AIoT",
  "Valid until {date}": "معتبر تا {date}",
  "Your code is saved. It becomes usable when AI Inference packages go on sale, and lasts 3 months from then.":
    "کدت ثبت شد. با شروع فروش بسته‌های AI Inference فعال می‌شود و از همان روز سه ماه اعتبار دارد.",
  "You completed the challenge!": "چالش را کامل کردی!",
  "From the first message to a dashboard and an alarm, you built it all in your own workspace.":
    "از اولین پیام تا داشبورد و هشدار، همه را در فضای کاری خودت ساختی.",
  "Device: {name}": "دستگاه: {name}",
  "View dashboard": "مشاهده داشبورد",
  "Report a problem": "گزارش مشکل",
  "Request a feature": "درخواست قابلیت",
  "Thanks, we've received it.": "ممنون، دریافت شد.",
  "Coming soon.": "به‌زودی.",
  "Preview data": "داده نمونه",
  "Staging only: the campaign service isn't connected yet. Pick a state to preview.":
    "فقط روی استیج: سرویس کمپین هنوز وصل نیست. یک وضعیت را برای پیش‌نمایش انتخاب کن.",
  "Not started": "شروع نشده",
  "0 points": "۰ امتیاز",
  "30 points": "۳۰ امتیاز",
  "60 points": "۶۰ امتیاز",
  "60, virtual only": "۶۰، فقط مجازی",
  "120 points": "۱۲۰ امتیاز",
  "Code received": "کد دریافت شد",
  // Rewards reached, virtual upgrade, points labels
  "{points} points": "{points} امتیاز",
  "Congratulations! You have won 80% off AIoT packages for 3 months.": "تبریک! شما برندهٔ ۸۰٪ تخفیف سه‌ماههٔ بسته‌های محصول AIoT شدید.",
  "Congratulations! You have won 50% off AI Inference for 3 months.": "تبریک! شما برندهٔ ٪۵۰ تخفیف سه‌ماههٔ محصول AI Inference شدید.",
  "Verify your mobile number to receive the code.": "برای دریافت کد، شماره موبایل خود را تأیید کنید.",
  "All five steps are done with a virtual device, at half points. Add a real device and redo them with it: each step you redo earns its full points, up to 120.": "هر پنج قدم با دستگاه مجازی و با نیمی از امتیاز انجام شده‌اند. یک دستگاه واقعی اضافه کنید و قدم‌ها را با آن تکرار کنید: هر قدمی که تکرار کنید امتیاز کامل می‌گیرد، تا ۱۲۰.",
  "Add a real device": "افزودن دستگاه واقعی",
  "+{points} more with a real device": "+{points} امتیاز بیشتر با دستگاه واقعی",

  // Reward stages and codes
  "{points}-point stage": "مرحلهٔ {points} امتیازی",
  "Reach 60 points and buy any AIoT package at 80% off, for three months in a row.": "به ۶۰ امتیاز برسید و هر بستهٔ AIoT را که بخواهید، تا سه ماه پشت سر هم با ۸۰٪ تخفیف بخرید.",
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

  // The week (5 to 11 Dey), the dashboard contest and the monthly AIoT code.
  "from 26 Dec": "از ۵ دی",
  "Saturday 26 December to Friday 1 January": "شنبه ۵ تا جمعه ۱۱ دی",
  "Until Friday 1 January, 23:59": "تا جمعه ۱۱ دی، ساعت ۲۳:۵۹",
  "Get ready": "آماده شو",
  "Starts Saturday 26 December": "شروع از شنبه ۵ دی",
  "By today's date": "بر اساس تاریخ امروز",
  "Before 26 December": "پیش از ۵ دی",
  "During the week": "در هفتهٔ چالش",
  "After 1 January": "پس از ۱۱ دی",
  "Saturday 26 December to Friday 1 January, 23:59 Tehran time": "شنبه ۵ تا جمعه ۱۱ دی، ساعت ۲۳:۵۹ به وقت تهران",
  "Starts in {days} days. Points count from 26 December.": "{days} روز تا شروع. امتیازها از ۵ دی شمرده می‌شوند.",
  "Under way. Points count until Friday 23:59.": "چالش در جریان است. امتیازها تا جمعه ساعت ۲۳:۵۹ شمرده می‌شوند.",
  "The challenge ended on {date}. Your codes stay here.": "چالش در {date} به پایان رسید. کدهای شما همین‌جا می‌مانند.",
  "The challenge has ended": "چالش به پایان رسید",
  "This workspace did not take part. Thank you for your interest.": "این فضای کاری در چالش شرکت نکرد. از توجه شما سپاسگزاریم.",
  "The challenge starts on Saturday 26 December. Get your device ready now, so you reach full points sooner during the week.": "چالش شنبه ۵ دی شروع می‌شود. از همین حالا دستگاه خود را آماده کنید تا در هفتهٔ چالش سریع‌تر به امتیاز کامل برسید.",
  "The Start button opens on Saturday 26 December.": "دکمهٔ شروع از شنبه ۵ دی فعال می‌شود.",
  "Reach 60 points and buy your monthly AIoT package at 80% off, once a month, up to three times in three months.": "با رسیدن به ۶۰ امتیاز، بستهٔ ماهانهٔ AIoT خود را با ۸۰٪ تخفیف بخرید؛ هر ماه یک بار و حداکثر سه بار در سه ماه.",
  "Special prize": "جایزهٔ ویژه",
  "The best-looking dashboard wins a 500 mg gold bar": "زیباترین داشبورد، یک میلی‌گلد ۵۰۰ میلی‌گرمی",
  "From 60 points, send the share link of your dashboard by Friday 1 January, 23:59. The Paapeli team judges real data, usefulness, readability and looks. One winner.": "از ۶۰ امتیاز به بعد، لینک اشتراک داشبورد خود را تا جمعه ۱۱ دی ساعت ۲۳:۵۹ بفرستید. داوری با تیم پاپلی و بر پایهٔ داده‌های واقعی، کاربردی بودن، خوانایی و ظاهر است. یک برنده.",
  "Send my dashboard": "ارسال داشبورد",
  "Entries open on 26 December.": "ارسال از ۵ دی باز می‌شود.",
  "Entries are closed.": "مهلت ارسال تمام شده است.",
  "Reach 60 points to enter.": "برای شرکت به ۶۰ امتیاز برسید.",
  "{left} of {max} monthly purchases left, one a month.": "{left} خرید از {max} خرید ماهانه باقی مانده، هر ماه یک بار.",
  "The Start button opens here shortly.": "دکمهٔ شروع به‌زودی در همین صفحه فعال می‌شود.",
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
  "80% off AIoT packages for 3 months": "خصم ٨٠٪ على باقات AIoT لثلاثة أشهر",
  "50% off AI Inference for 3 months": "خصم ٥٠٪ على منتج AI Inference لمدة ٣ أشهر",
  "Worth up to 11,952,000 Toman: three months of the Pro package.": "بقيمة تصل إلى ١١٬٩٥٢٬٠٠٠ تومان، لثلاثة أشهر من باقة Pro.",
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
  "Choose an AIoT package": "اختيار باقة AIoT",
  "Valid until {date}": "صالح حتى {date}",
  "Your code is saved. It becomes usable when AI Inference packages go on sale, and lasts 3 months from then.":
    "تم حفظ رمزك. يصبح صالحاً عند بدء بيع باقات AI Inference ويستمر ٣ أشهر من ذلك اليوم.",
  "You completed the challenge!": "أكملت التحدي!",
  "From the first message to a dashboard and an alarm, you built it all in your own workspace.":
    "من أول رسالة إلى لوحة المعلومات والإنذار، بنيت كل شيء في مساحة عملك.",
  "Device: {name}": "الجهاز: {name}",
  "View dashboard": "عرض لوحة المعلومات",
  "Report a problem": "الإبلاغ عن مشكلة",
  "Request a feature": "طلب ميزة",
  "Thanks, we've received it.": "شكراً، تم الاستلام.",
  "Coming soon.": "قريباً.",
  "Preview data": "بيانات تجريبية",
  "Staging only: the campaign service isn't connected yet. Pick a state to preview.":
    "على بيئة الاختبار فقط: خدمة الحملة غير متصلة بعد. اختر حالة للمعاينة.",
  "Not started": "لم يبدأ",
  "0 points": "٠ نقطة",
  "30 points": "٣٠ نقطة",
  "60 points": "٦٠ نقطة",
  "60, virtual only": "٦٠، افتراضي فقط",
  "120 points": "١٢٠ نقطة",
  "Code received": "تم استلام الرمز",
  // Rewards reached, virtual upgrade, points labels
  "{points} points": "{points} نقطة",
  "Congratulations! You have won 80% off AIoT packages for 3 months.": "تهانينا! لقد ربحت خصم ٨٠٪ على باقات AIoT لثلاثة أشهر.",
  "Congratulations! You have won 50% off AI Inference for 3 months.": "تهانينا! لقد ربحت خصم ٪٥٠ على AI Inference لمدة ٣ أشهر.",
  "Verify your mobile number to receive the code.": "أكّد رقم جوالك لتحصل على الرمز.",
  "All five steps are done with a virtual device, at half points. Add a real device and redo them with it: each step you redo earns its full points, up to 120.": "أُنجزت الخطوات الخمس بجهاز افتراضي وبنصف النقاط. أضف جهازاً حقيقياً وكرّر الخطوات به: كل خطوة تكرّرها تحصل على نقاطها كاملة، حتى ١٢٠.",
  "Add a real device": "إضافة جهاز حقيقي",
  "+{points} more with a real device": "+{points} نقطة إضافية بجهاز حقيقي",

  // Reward stages and codes
  "{points}-point stage": "مرحلة {points} نقطة",
  "Reach 60 points and buy any AIoT package at 80% off, for three months in a row.": "اجمع ٦٠ نقطة واشترِ أي باقة AIoT بخصم ٨٠٪ لثلاثة أشهر متتالية.",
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

  // The week (5 to 11 Dey), the dashboard contest and the monthly AIoT code.
  "from 26 Dec": "من ٢٦ ديسمبر",
  "Saturday 26 December to Friday 1 January": "من السبت ٢٦ ديسمبر إلى الجمعة ١ يناير",
  "Until Friday 1 January, 23:59": "حتى الجمعة ١ يناير، الساعة ٢٣:٥٩",
  "Get ready": "استعد",
  "Starts Saturday 26 December": "يبدأ السبت ٢٦ ديسمبر",
  "By today's date": "حسب تاريخ اليوم",
  "Before 26 December": "قبل ٢٦ ديسمبر",
  "During the week": "خلال أسبوع التحدي",
  "After 1 January": "بعد ١ يناير",
  "Saturday 26 December to Friday 1 January, 23:59 Tehran time": "من السبت ٢٦ ديسمبر إلى الجمعة ١ يناير، الساعة ٢٣:٥٩ بتوقيت طهران",
  "Starts in {days} days. Points count from 26 December.": "يبدأ بعد {days} أيام. تُحتسب النقاط من ٢٦ ديسمبر.",
  "Under way. Points count until Friday 23:59.": "التحدي جارٍ. تُحتسب النقاط حتى الجمعة الساعة ٢٣:٥٩.",
  "The challenge ended on {date}. Your codes stay here.": "انتهى التحدي في {date}. تبقى رموزك هنا.",
  "The challenge has ended": "انتهى التحدي",
  "This workspace did not take part. Thank you for your interest.": "لم تشارك مساحة العمل هذه في التحدي. شكراً لاهتمامك.",
  "The challenge starts on Saturday 26 December. Get your device ready now, so you reach full points sooner during the week.": "يبدأ التحدي يوم السبت ٢٦ ديسمبر. جهّز جهازك من الآن لتصل إلى النقاط الكاملة أسرع خلال الأسبوع.",
  "The Start button opens on Saturday 26 December.": "يُفعَّل زر البدء يوم السبت ٢٦ ديسمبر.",
  "Reach 60 points and buy your monthly AIoT package at 80% off, once a month, up to three times in three months.": "عند ٦٠ نقطة، اشترِ باقة AIoT الشهرية بخصم ٨٠٪، مرة كل شهر وحتى ثلاث مرات خلال ثلاثة أشهر.",
  "Special prize": "جائزة خاصة",
  "The best-looking dashboard wins a 500 mg gold bar": "أجمل لوحة معلومات تفوز بسبيكة ذهب ٥٠٠ ملغ",
  "From 60 points, send the share link of your dashboard by Friday 1 January, 23:59. The Paapeli team judges real data, usefulness, readability and looks. One winner.": "من ٦٠ نقطة، أرسل رابط مشاركة لوحة معلوماتك حتى الجمعة ١ يناير الساعة ٢٣:٥٩. يحكّم فريق Paapeli على أساس واقعية البيانات وفائدتها ووضوحها ومظهرها. فائز واحد.",
  "Send my dashboard": "أرسل لوحتي",
  "Entries open on 26 December.": "يُفتح الإرسال في ٢٦ ديسمبر.",
  "Entries are closed.": "انتهت مهلة الإرسال.",
  "Reach 60 points to enter.": "اوصل إلى ٦٠ نقطة للمشاركة.",
  "{left} of {max} monthly purchases left, one a month.": "تبقّى {left} من {max} عمليات شراء شهرية، مرة كل شهر.",
  "The Start button opens here shortly.": "سيُفعَّل زر البدء في هذه الصفحة قريباً.",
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
