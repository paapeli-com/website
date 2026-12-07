import { useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, Clock, Download, FileUp, KeyRound, Loader2, XCircle } from "lucide-react";
import {
  BULK_IMPORT_MAX_ROWS,
  BULK_IMPORT_WINDOW_MINUTES,
  useBulkCreateDevicesMutation,
  useGetProductDeviceTypesQuery,
  type BulkImportDeviceRow,
  type BulkImportResponse,
} from "@paapeli/api";
import { Button } from "@/features/factory/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/features/factory/components/ui/dialog";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { useAssetLocations, ROOT_LOCATION_NAME } from "@/features/factory/hooks/useAssetLocations";
import { currentProductKey } from "@/features/factory/lib/product";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { apiErrorMessage, apiProblem } from "@/shared/lib/apiError";
import { downloadCsv } from "@/shared/lib/downloadCsv";
import { cn } from "@/shared/lib/utils";

/* Bulk import: a CSV of devices in, every device created with a generated
 * access token, and a CSV of the tokens out.
 *
 * The file is read and checked here, row by row, before anything is sent:
 * the device type must be in the product's catalog, the location must be one
 * of the workspace's locations, a name may appear once. Only the rows that
 * pass are sent, in one request (POST /devices/{ws}/{pk}/bulk). The gateway
 * enforces the limits again: at most 200 rows, one import per product every
 * 15 minutes. The tokens come back once, in that response, and are not kept
 * by the panel: they are offered as a download and dropped when the dialog
 * closes. */

type Lang = "en" | "fa" | "ar";

const T = {
  title: { en: "Import devices", fa: "افزودن دسته‌جمعی دستگاه‌ها", ar: "استيراد الأجهزة" },
  desc: {
    en: "Create many devices from one CSV file. Each device gets its own access token.",
    fa: "چند دستگاه را با یک فایل CSV بسازید. هر دستگاه توکن دسترسی خودش را می‌گیرد.",
    ar: "أنشئ عدة أجهزة من ملف CSV واحد. يحصل كل جهاز على رمز وصول خاص به.",
  },
  step1: { en: "1. Get the template", fa: "۱. دریافت فایل نمونه", ar: "١. تنزيل القالب" },
  step1Text: {
    en: "Download the sample file and open it in Excel or any spreadsheet. Write one device in each row, then save it as CSV (UTF-8).",
    fa: "فایل نمونه را دریافت کنید و در Excel یا هر برنامهٔ صفحه‌گسترده باز کنید. در هر سطر یک دستگاه بنویسید و فایل را با قالب CSV (UTF-8) ذخیره کنید.",
    ar: "نزّل الملف النموذجي وافتحه في Excel أو أي برنامج جداول. اكتب جهازاً واحداً في كل سطر، ثم احفظه بصيغة CSV (UTF-8).",
  },
  step2: { en: "2. Upload and check", fa: "۲. بارگذاری و بررسی", ar: "٢. الرفع والتحقق" },
  step2Text: {
    en: `Choose your file. The panel checks every row before anything is created. Up to ${BULK_IMPORT_MAX_ROWS} devices and 1 MB per file.`,
    fa: `فایل خود را انتخاب کنید. پنل پیش از ساخت هر دستگاه، همهٔ سطرها را بررسی می‌کند. حداکثر ${BULK_IMPORT_MAX_ROWS} دستگاه و ۱ مگابایت در هر فایل.`,
    ar: `اختر ملفك. تتحقق اللوحة من كل سطر قبل إنشاء أي جهاز. حتى ${BULK_IMPORT_MAX_ROWS} جهاز و1 ميغابايت لكل ملف.`,
  },
  step3: { en: "3. Create and download the tokens", fa: "۳. ساخت و دریافت توکن‌ها", ar: "٣. الإنشاء وتنزيل الرموز" },
  step3Text: {
    en: "Each device that is created gets its own access token. You download them all in one CSV file, which is offered only once.",
    fa: "هر دستگاهی که ساخته شود توکن دسترسی خودش را می‌گیرد. همهٔ توکن‌ها را در یک فایل CSV دریافت می‌کنید که فقط یک بار ارائه می‌شود.",
    ar: "يحصل كل جهاز يُنشأ على رمز وصول خاص به. تنزّل الرموز كلها في ملف CSV واحد يُعرض مرة واحدة فقط.",
  },
  limit: {
    en: `One import every ${BULK_IMPORT_WINDOW_MINUTES} minutes for this product in this workspace. The time counts from the start of the previous import, whoever made it.`,
    fa: `برای این محصول در این فضای کاری، هر ${BULK_IMPORT_WINDOW_MINUTES} دقیقه فقط یک بار می‌توان فایل بارگذاری کرد. این زمان از شروع بارگذاری قبلی شمرده می‌شود، هر عضوی که آن را انجام داده باشد.`,
    ar: `استيراد واحد كل ${BULK_IMPORT_WINDOW_MINUTES} دقيقة لهذا المنتج في مساحة العمل هذه. تُحسب المدة من بدء الاستيراد السابق، أياً كان من قام به.`,
  },
  guide: {
    en: "Guide: columns, examples and the tokens file",
    fa: "راهنما: ستون‌ها، نمونه و فایل توکن‌ها",
    ar: "الدليل: الأعمدة والأمثلة وملف الرموز",
  },
  template: { en: "Download template", fa: "دریافت فایل نمونه", ar: "تنزيل القالب" },
  choose: { en: "Choose CSV file", fa: "انتخاب فایل CSV", ar: "اختيار ملف CSV" },
  rowCol: { en: "Row", fa: "سطر", ar: "السطر" },
  nameCol: { en: "Name", fa: "نام", ar: "الاسم" },
  typeCol: { en: "Type", fa: "نوع", ar: "النوع" },
  locationCol: { en: "Location", fa: "مکان", ar: "الموقع" },
  checkCol: { en: "Check", fa: "بررسی", ar: "التحقق" },
  resultCol: { en: "Result", fa: "نتیجه", ar: "النتيجة" },
  ok: { en: "Ready", fa: "آماده", ar: "جاهز" },
  summary: {
    en: "{ok} of {all} rows are ready. Rows with a problem are skipped.",
    fa: "{ok} از {all} سطر آماده است. سطرهای دارای مشکل ساخته نمی‌شوند.",
    ar: "{ok} من {all} سطرًا جاهزة. تُتخطى السطور التي بها مشكلة.",
  },
  create: { en: "Create {n} devices", fa: "ساخت {n} دستگاه", ar: "إنشاء {n} جهاز" },
  creating: { en: "Creating devices…", fa: "در حال ساخت دستگاه‌ها…", ar: "جارٍ إنشاء الأجهزة…" },
  another: { en: "Choose another file", fa: "انتخاب فایل دیگر", ar: "اختيار ملف آخر" },
  close: { en: "Close", fa: "بستن", ar: "إغلاق" },
  done: {
    en: "{created} devices created, {failed} failed.",
    fa: "{created} دستگاه ساخته شد، {failed} مورد ناموفق.",
    ar: "تم إنشاء {created} جهاز، وفشل {failed}.",
  },
  tokens: { en: "Download tokens", fa: "دریافت فایل توکن‌ها", ar: "تنزيل الرموز" },
  tokensOnce: {
    en: "The tokens are shown only now. Download the file and keep it somewhere safe before you close this window.",
    fa: "توکن‌ها فقط همین حالا نمایش داده می‌شوند. پیش از بستن این پنجره فایل را دریافت کنید و در جای امنی نگه دارید.",
    ar: "تظهر الرموز الآن فقط. نزّل الملف واحفظه في مكان آمن قبل إغلاق هذه النافذة.",
  },
  closeAnyway: {
    en: "You have not downloaded the tokens. Close anyway?",
    fa: "فایل توکن‌ها را دریافت نکرده‌اید. با این حال بسته شود؟",
    ar: "لم تنزّل الرموز بعد. هل تريد الإغلاق على أي حال؟",
  },
  errEmpty: { en: "The file has no device rows.", fa: "فایل هیچ سطر دستگاهی ندارد.", ar: "لا يحتوي الملف على سطور أجهزة." },
  errHeader: {
    en: "The first row must be the column names: name, type, location, label, description.",
    fa: "سطر اول باید نام ستون‌ها باشد: name، type، location، label، description.",
    ar: "يجب أن يكون السطر الأول أسماء الأعمدة: name وtype وlocation وlabel وdescription.",
  },
  errTooMany: {
    en: `The file has more than ${BULK_IMPORT_MAX_ROWS} rows. Split it into smaller files.`,
    fa: `فایل بیش از ${BULK_IMPORT_MAX_ROWS} سطر دارد. آن را به چند فایل کوچک‌تر تقسیم کنید.`,
    ar: `يحتوي الملف على أكثر من ${BULK_IMPORT_MAX_ROWS} سطرًا. قسّمه إلى ملفات أصغر.`,
  },
  errFileSize: { en: "The file is larger than 1 MB.", fa: "حجم فایل بیش از ۱ مگابایت است.", ar: "حجم الملف أكبر من 1 ميغابايت." },
  errRequestSize: {
    en: "The rows are too large to send at once. Shorten the descriptions or split the file.",
    fa: "حجم سطرها برای ارسال یک‌جا زیاد است. توضیحات را کوتاه‌تر کنید یا فایل را تقسیم کنید.",
    ar: "السطور كبيرة جدًا لإرسالها دفعة واحدة. اختصر الأوصاف أو قسّم الملف.",
  },
  errName: { en: "Name is missing", fa: "نام وارد نشده", ar: "الاسم مفقود" },
  errNameLong: { en: "Name is longer than 255 characters", fa: "نام بیش از ۲۵۵ نویسه است", ar: "الاسم أطول من 255 حرفًا" },
  errDup: { en: "Same name as an earlier row", fa: "نام تکراری با سطر قبلی", ar: "الاسم مكرر مع سطر سابق" },
  errType: { en: "Unknown device type", fa: "نوع دستگاه ناشناخته", ar: "نوع جهاز غير معروف" },
  errLocation: { en: "Unknown location", fa: "مکان ناشناخته", ar: "موقع غير معروف" },
  errLocationAmbiguous: {
    en: "More than one location has this name. Write the full path",
    fa: "چند مکان با این نام وجود دارد. مسیر کامل را بنویسید",
    ar: "أكثر من موقع بهذا الاسم. اكتب المسار الكامل",
  },
  errDescLong: { en: "Description is longer than 500 characters", fa: "توضیحات بیش از ۵۰۰ نویسه است", ar: "الوصف أطول من 500 حرف" },
  errLabelLong: { en: "Label is longer than 255 characters", fa: "برچسب بیش از ۲۵۵ نویسه است", ar: "التسمية أطول من 255 حرفًا" },
  tooSoon: {
    en: "Only one import is allowed every {window} minutes. Try again in about {minutes} minutes.",
    fa: "هر {window} دقیقه فقط یک بار می‌توانید فایل بارگذاری کنید. حدود {minutes} دقیقهٔ دیگر دوباره تلاش کنید.",
    ar: "يُسمح باستيراد واحد كل {window} دقيقة. حاول مرة أخرى بعد نحو {minutes} دقيقة.",
  },
  failed: { en: "The import could not be done.", fa: "افزودن دسته‌جمعی انجام نشد.", ar: "تعذّر تنفيذ الاستيراد." },
  loadingCatalog: { en: "Loading device types and locations…", fa: "در حال بارگذاری نوع‌ها و مکان‌ها…", ar: "جارٍ تحميل الأنواع والمواقع…" },
} satisfies Record<string, Record<Lang, string>>;

const COLUMNS = ["name", "type", "location", "label", "description"] as const;
const MAX_FILE_BYTES = 1024 * 1024;
/* The gateway reads at most 256 KB of request body; keep a margin. */
const MAX_REQUEST_BYTES = 240 * 1024;

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  // Blank lines (a trailing newline, spacer rows) are not devices.
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

type Checked = { line: number; name: string; typeLabel: string; locationLabel: string; row?: BulkImportDeviceRow; error?: string };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s*[>/]\s*/g, " > ").replace(/\s+/g, " ");

export function DeviceImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { language, isRTL, t } = useLanguage();
  const lang = ((language as Lang) in T.title ? language : "en") as Lang;
  const tt = (k: keyof typeof T, vars: Record<string, string | number> = {}) =>
    Object.entries(vars).reduce((s, [k2, v]) => s.split(`{${k2}}`).join(String(v)), T[k][lang]);
  const workspaceId = useWorkspaceId() ?? "";
  const { data: catalog, isLoading: typesLoading } = useGetProductDeviceTypesQuery(currentProductKey());
  const { options: locations, isLoading: locationsLoading } = useAssetLocations();
  const bulk = useBulkCreateDevicesMutation();
  const fileRef = useRef<HTMLInputElement>(null);

  const [checked, setChecked] = useState<Checked[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkImportResponse | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [savedTokens, setSavedTokens] = useState(false);

  const types = useMemo(() => (catalog ?? []).filter((t) => t.enabled), [catalog]);
  const ready = !typesLoading && !locationsLoading;

  const reset = () => {
    setChecked(null); setFileError(null); setResult(null); setSendError(null); setSavedTokens(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const close = () => {
    // The tokens exist only in this dialog: confirm before they are lost.
    if (result && result.created > 0 && !savedTokens && !window.confirm(tt("closeAnyway"))) return;
    reset();
    onOpenChange(false);
  };

  const resolveType = (raw: string) => {
    const v = raw.trim().toLowerCase();
    return types.find((t) => t.deviceType.toLowerCase() === v || (t.label ?? "").trim().toLowerCase() === v);
  };

  const resolveLocation = (raw: string): { id?: string; label: string; error?: string } => {
    const root = locations[0];
    if (!raw.trim()) return { id: root?.id, label: root ? ROOT_LOCATION_NAME : "" };
    const want = norm(raw);
    const rootName = norm(ROOT_LOCATION_NAME);
    const exact = locations.find((l) => norm(l.path) === want || norm(l.path) === `${rootName} > ${want}`);
    if (exact) return { id: exact.id, label: exact.path };
    const byLeaf = locations.filter((l) => norm(l.path.split(" > ").pop() ?? "") === want);
    if (byLeaf.length === 1) return { id: byLeaf[0].id, label: byLeaf[0].path };
    return { label: raw, error: byLeaf.length > 1 ? tt("errLocationAmbiguous") : tt("errLocation") };
  };

  const onFile = async (file: File) => {
    reset();
    if (file.size > MAX_FILE_BYTES) return setFileError(tt("errFileSize"));
    const table = parseCsv(await file.text());
    const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
    if (!header.includes("name") || !header.includes("type")) return setFileError(tt("errHeader"));
    const body = table.slice(1);
    if (body.length === 0) return setFileError(tt("errEmpty"));
    if (body.length > BULK_IMPORT_MAX_ROWS) return setFileError(tt("errTooMany"));
    const col = (r: string[], name: (typeof COLUMNS)[number]) => {
      const i = header.indexOf(name);
      return i === -1 ? "" : (r[i] ?? "").trim();
    };
    const seen = new Set<string>();
    setChecked(body.map((r, i) => {
      const name = col(r, "name");
      const typeRaw = col(r, "type");
      const type = resolveType(typeRaw);
      const location = resolveLocation(col(r, "location"));
      const label = col(r, "label");
      const description = col(r, "description");
      const key = name.toLowerCase();
      const error =
        !name ? tt("errName")
        : [...name].length > 255 ? tt("errNameLong")
        : seen.has(key) ? tt("errDup")
        : !type ? tt("errType")
        : location.error ? location.error
        : [...label].length > 255 ? tt("errLabelLong")
        : [...description].length > 500 ? tt("errDescLong")
        : undefined;
      if (name) seen.add(key);
      return {
        line: i + 2,
        name,
        typeLabel: type ? type.label || type.deviceType : typeRaw,
        locationLabel: location.label,
        error,
        row: error ? undefined : {
          name,
          type: type!.deviceType,
          label: label || null,
          description: description || null,
          assetId: location.id!,
        },
      };
    }));
  };

  const valid = (checked ?? []).filter((c) => c.row);

  const send = async () => {
    const rows = valid.map((c) => c.row!);
    if (new Blob([JSON.stringify({ devices: rows })]).size > MAX_REQUEST_BYTES) return setSendError(tt("errRequestSize"));
    setSendError(null);
    try {
      setResult(await bulk.mutateAsync({ workspaceId, productKey: currentProductKey(), devices: rows }));
    } catch (error) {
      const { status, retryAfterSeconds } = apiProblem(error);
      setSendError(status === 429
        ? tt("tooSoon", { window: BULK_IMPORT_WINDOW_MINUTES, minutes: Math.max(1, Math.ceil((retryAfterSeconds ?? 60) / 60)) })
        : apiErrorMessage(error, tt("failed")));
    }
  };

  const downloadTokens = () => {
    if (!result) return;
    downloadCsv("device-tokens", ["name", "status", "deviceId", "accessToken", "error"],
      result.results.map((r) => [r.name, r.status, r.deviceId ?? "", r.accessToken ?? "", r.error ?? ""]));
    setSavedTokens(true);
  };

  const downloadTemplate = () => {
    /* A type the import can really create: the general type if the catalog
       has one, never a virtual one (those are made by the gateway, not by
       a token-holding device). */
    const real = types.filter((dt) => !/^virtual/i.test(dt.deviceType));
    const type = (real.find((dt) => /^(default|general)([ _-]?device)?$/i.test(dt.deviceType)) ?? real[0])?.deviceType ?? "default";
    downloadCsv("device-import-template", [...COLUMNS], [
      ["boiler-temp-01", type, ROOT_LOCATION_NAME, "Boiler temperature", "Optional description"],
      ["boiler-temp-02", type, "", "", ""],
    ]);
  };

  const th = "px-3 py-2 text-start text-xs font-medium text-muted-foreground";
  const td = "px-3 py-2 text-xs";

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DialogContent data-uniform-type dir={isRTL ? "rtl" : "ltr"} className="w-[min(56rem,calc(100vw-2rem))] max-w-none content-start min-h-[min(36rem,85vh)] max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">{tt("title")}</DialogTitle>
          <DialogDescription className="text-sm">{tt("desc")}</DialogDescription>
        </DialogHeader>

        {!result && (
          <div className="space-y-4">
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
              onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])} />
            <div className="grid gap-3 md:grid-cols-3">
              <section className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">{tt("step1")}</h3>
                <p className="flex-1 text-xs leading-5 text-muted-foreground">{tt("step1Text")}</p>
                <Button size="sm" variant="outline" className="w-fit" onClick={downloadTemplate} disabled={!ready}>
                  <Download className="h-4 w-4 me-1.5" />{tt("template")}
                </Button>
              </section>
              <section className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">{tt("step2")}</h3>
                <p className="flex-1 text-xs leading-5 text-muted-foreground">{tt("step2Text")}</p>
                <Button size="sm" className="w-fit" onClick={() => fileRef.current?.click()} disabled={!ready || bulk.isPending}>
                  {ready ? <FileUp className="h-4 w-4 me-1.5" /> : <Loader2 className="h-4 w-4 me-1.5 animate-spin" />}
                  {checked ? tt("another") : tt("choose")}
                </Button>
              </section>
              <section className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">{tt("step3")}</h3>
                <p className="flex-1 text-xs leading-5 text-muted-foreground">{tt("step3Text")}</p>
              </section>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-2 rounded-md bg-muted px-3 py-2 text-xs leading-5 text-muted-foreground">
              <span className="flex items-start gap-1.5"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />{tt("limit")}</span>
              <a
                href={`https://docs.paapeli.com/${lang === "en" ? "" : `${lang}/`}docs/Tutorials/connect-first-device#bulk-import`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />{tt("guide")}
              </a>
            </div>
            {!ready && <p className="text-xs text-muted-foreground">{tt("loadingCatalog")}</p>}
            {fileError && <p className="flex items-center gap-1.5 text-xs text-destructive"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />{fileError}</p>}

            {checked && (
              <>
                <p className="text-xs text-muted-foreground">{tt("summary", { ok: valid.length, all: checked.length })}</p>
                <div className="max-h-72 overflow-auto rounded-md border border-border">
                  <table className="w-full">
                    <thead className="sticky top-0 bg-card">
                      <tr className="border-b border-border">
                        <th className={th}>{tt("rowCol")}</th><th className={th}>{tt("nameCol")}</th>
                        <th className={th}>{tt("typeCol")}</th><th className={th}>{tt("locationCol")}</th><th className={th}>{tt("checkCol")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checked.map((c) => (
                        <tr key={c.line} className="border-b border-border last:border-0">
                          <td className={cn(td, "text-muted-foreground")}>{c.line}</td>
                          <td className={td} dir="auto">{c.name}</td>
                          <td className={td} dir="auto">{c.typeLabel}</td>
                          <td className={cn(td, "max-w-[14rem] truncate")} dir="auto" title={c.locationLabel}>{c.locationLabel.replace(ROOT_LOCATION_NAME, t("rootLocationName"))}</td>
                          <td className={td}>
                            {c.error
                              ? <span className="inline-flex items-center gap-1 text-destructive"><XCircle className="h-3.5 w-3.5 shrink-0" />{c.error}</span>
                              : <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" />{tt("ok")}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {sendError && <p className="flex items-center gap-1.5 text-xs text-destructive"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />{sendError}</p>}
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={close} disabled={bulk.isPending}>{tt("close")}</Button>
                  <Button size="sm" onClick={() => void send()} disabled={valid.length === 0 || bulk.isPending}>
                    {bulk.isPending && <Loader2 className="h-4 w-4 me-1.5 animate-spin" />}
                    {bulk.isPending ? tt("creating") : tt("create", { n: valid.length })}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <p className="text-sm font-medium">{tt("done", { created: result.created, failed: result.failed })}</p>
            {result.created > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200">
                <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />{tt("tokensOnce")}
              </div>
            )}
            <div className="max-h-72 overflow-auto rounded-md border border-border">
              <table className="w-full">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b border-border"><th className={th}>{tt("nameCol")}</th><th className={th}>{tt("resultCol")}</th></tr>
                </thead>
                <tbody>
                  {result.results.map((r) => (
                    <tr key={r.row} className="border-b border-border last:border-0">
                      <td className={td} dir="auto">{r.name}</td>
                      <td className={td}>
                        {r.status === "CREATED"
                          ? <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" />{tt("ok")}</span>
                          : <span className="inline-flex items-center gap-1 text-destructive" dir="auto"><XCircle className="h-3.5 w-3.5 shrink-0" />{r.error}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={close}>{tt("close")}</Button>
              {result.created > 0 && <Button size="sm" onClick={downloadTokens}><Download className="h-4 w-4 me-1.5" />{tt("tokens")}</Button>}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
