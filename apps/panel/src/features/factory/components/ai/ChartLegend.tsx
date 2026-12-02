import { useLanguage } from "@/features/factory/contexts/LanguageContext";

type Entry = {
  value?: string;
  color?: string;
  type?: string;
  payload?: { strokeDasharray?: string | number; fill?: string; stroke?: string };
};

/* The charts' legend: a swatch that looks like its mark (a filled band, a
   solid or a dashed line), then the name, with room between the entries. The
   chart itself is laid out left to right, so the text states its direction. */
export const ChartLegend = ({ payload }: { payload?: Entry[] }) => {
  const { isRTL } = useLanguage();
  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 text-xs text-muted-foreground">
      {(payload ?? []).filter((e) => e.type !== "none" && e.value?.trim()).map((e) => {
        const band = e.payload?.stroke === "none";
        return (
          <span key={e.value} className="inline-flex items-center gap-2">
            {band ? (
              <span className="h-3 w-4 shrink-0 rounded-sm opacity-25" style={{ background: e.payload?.fill }} />
            ) : (
              <span
                className="w-4 shrink-0 border-t-2"
                style={{ borderColor: e.color, borderTopStyle: e.payload?.strokeDasharray ? "dashed" : "solid" }}
              />
            )}
            <span>{e.value}</span>
          </span>
        );
      })}
    </div>
  );
};
