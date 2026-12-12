import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { telemetryService, type TelemetryPoint } from "@paapeli/api";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ReferenceLine,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TriangleAlert } from "lucide-react";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { currentProductKey } from "@/features/factory/lib/product";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { fmtDateTime, fmtTimeTick, noDataSpans, toNumber } from "@/features/factory/components/dashboard/DeviceTelemetrySource";
import { AXIS_TEXT, Hint, SERIES_COLORS, compactNumber, useBoxSize } from "./chartKit";
import type { WidgetRenderProps } from "./types";

const T = {
  noSeries: { en: "Pick a device and a telemetry key in the widget settings", ar: "اختر جهازًا ومفتاح قياس في إعدادات العنصر", fa: "در تنظیمات ویجت یک دستگاه و کلید تله‌متری انتخاب کنید" },
  noData: { en: "No data in this time range", ar: "لا توجد بيانات في هذه الفترة", fa: "در این بازه داده‌ای وجود ندارد" },
  noDataShort: { en: "No data", ar: "لا توجد بيانات", fa: "بدون داده" },
  failed: { en: "Couldn't load telemetry", ar: "تعذر تحميل القياسات", fa: "بارگذاری تله‌متری ممکن نشد" },
  partlyFailed: { en: "Some data couldn't be refreshed", ar: "تعذر تحديث بعض البيانات", fa: "برخی داده‌ها به‌روز نشدند" },
  queryUnsupported: { en: "Device-query sources aren't available yet", ar: "مصادر استعلام الأجهزة غير متاحة بعد", fa: "منبع «جستجوی دستگاه» هنوز در دسترس نیست" },
};

// ReferenceArea renders these SVG props, but Recharts 3's typings drop them.
const NO_DATA_FILL = { fill: "hsl(var(--muted-foreground))", fillOpacity: 0.08, stroke: "none" } as Record<string, unknown>;
const SELECTION_FILL = { fill: "hsl(var(--primary))", fillOpacity: 0.15, stroke: "hsl(var(--primary))", strokeOpacity: 0.4 } as Record<string, unknown>;
/** The gateway's cap on points per key in one request. */
const MAX_POINTS = 10_000;
/** Windows up to this long are read as raw readings; 1 Hz fits under MAX_POINTS. */
const RAW_SPAN_MS = 2 * 3_600_000;
/** A longer window is averaged into about this many buckets, so all of it arrives. */
const TARGET_BUCKETS = 720;

/**
 * How a window is read. Raw readings, capped at MAX_POINTS, stopped part way
 * through a long window: a device reporting every few seconds filled the cap
 * within the first hours of a day and the rest of the day came back empty.
 * Raw reads are newest first, so a cut drops the oldest end; past RAW_SPAN_MS
 * the window is averaged per bucket instead, which also covers windows over
 * the gateway's 31-day raw limit.
 */
const historyQuery = (start: number, end: number) => {
  const startTs = Math.floor(start);
  const endTs = Math.ceil(end);
  const span = Math.max(1, endTs - startTs);
  if (span <= RAW_SPAN_MS) {
    return { startTs, endTs, limit: MAX_POINTS, order: "DESC" as const };
  }
  const interval = Math.max(1000, Math.ceil(span / TARGET_BUCKETS));
  return {
    startTs,
    endTs,
    aggregation: "AVG" as const,
    interval,
    limit: Math.ceil(span / interval) + 1,
    order: "ASC" as const,
  };
};


type Options = {
  showLegend?: boolean;
  yAxis?: { min?: number; max?: number };
  thresholds?: Array<{ value: number; label?: string; color: string }>;
};

/**
 * The "timeseries-chart" widget: one line per `data` item, read from
 * GET /telemetry/{ws}/{pk}/devices/{deviceId}/timeseries — one request per
 * device, asking for all of that device's keys at once.
 */
export function TimeseriesChartWidget({ widget, dataSources, window: [start, end], timeZone, lang, onZoom }: WidgetRenderProps) {
  const workspaceId = useWorkspaceId() ?? "";
  const options = (widget.options ?? {}) as Options;

  /* Series, and the device requests that feed them. */
  const series = useMemo(
    () =>
      widget.data.map((d, i) => ({
        id: `s${i}`,
        item: d,
        source: dataSources[d.source],
        label: d.label?.trim() || d.key,
        unit: d.unit?.trim() || "",
      })),
    [widget.data, dataSources],
  );
  const byDevice = useMemo(() => {
    const m = new Map<string, Set<string>>();
    series.forEach((s) => {
      if (s.source?.type !== "device") return;
      const keys = m.get(s.source.deviceId) ?? new Set<string>();
      keys.add(s.item.key);
      m.set(s.source.deviceId, keys);
    });
    return [...m.entries()].map(([deviceId, keys]) => ({ deviceId, keys: [...keys].sort() }));
  }, [series]);

  const results = useQueries({
    queries: byDevice.map(({ deviceId, keys }) => ({
      queryKey: ["telemetryHistory", workspaceId, currentProductKey(), deviceId, keys.join(","), start, end],
      queryFn: () => telemetryService.getHistory(workspaceId, currentProductKey(), deviceId, { keys, ...historyQuery(start, end) }),
      enabled: !!workspaceId,
      // Keep drawing the last result while a refresh or a new window loads.
      placeholderData: (prev: unknown) => prev,
    })),
  }) as Array<{ data?: Record<string, TelemetryPoint[]>; isLoading: boolean; isError: boolean; error: unknown }>;

  const telemetryOf = new Map(byDevice.map((d, i) => [d.deviceId, results[i]?.data]));
  // No loading indicator: until the first response the chart is drawn empty.
  const loading = results.some((r) => r.isLoading);
  const errored = results.filter((r) => r.isError);
  const errorText = errored.length ? apiErrorMessage(errored[0].error, T.failed[lang]) : "";

  /* One row per timestamp; a row carries only the series that reported then. */
  // Cheap enough to rebuild each render: a few thousand points at most.
  const { rows, times } = (() => {
    const at = new Map<number, Record<string, number>>();
    series.forEach((s) => {
      if (s.source?.type !== "device") return;
      const points = telemetryOf.get(s.source.deviceId)?.[s.item.key] ?? [];
      points.forEach((p) => {
        const ts = Number(p.ts);
        const y = toNumber(p.value);
        if (y === null || !Number.isFinite(ts) || ts < start || ts > end) return;
        at.set(ts, { ...(at.get(ts) ?? {}), [s.id]: y });
      });
    });
    const sorted = [...at.entries()].sort(([a], [b]) => a - b);
    return { rows: sorted.map(([t, v]) => ({ t, ...v })), times: sorted.map(([t]) => t) };
  })();

  const [selection, setSelection] = useState<{ from: number; to: number } | null>(null);
  const [boxRef, box] = useBoxSize<HTMLDivElement>();

  if (series.length === 0) return <Hint>{T.noSeries[lang]}</Hint>;
  if (series.every((s) => s.source?.type === "deviceQuery")) return <Hint>{T.queryUnsupported[lang]}</Hint>;
  if (errored.length && rows.length === 0 && !loading) {
    return (
      <Hint>
        <span className="inline-flex items-center gap-1.5 text-destructive" title={errorText}>
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" />{T.failed[lang]}
        </span>
      </Hint>
    );
  }
  if (rows.length === 0 && !loading) return <Hint>{T.noData[lang]}</Hint>;

  const span = end - start;
  const units = [...new Set(series.map((s) => s.unit).filter(Boolean))];
  const yLabel = units.length === 1 ? units[0] : undefined;
  const showLegend = options.showLegend ?? series.length > 1;
  const yDomain: [number | "auto", number | "auto"] = [
    typeof options.yAxis?.min === "number" ? options.yAxis.min : "auto",
    typeof options.yAxis?.max === "number" ? options.yAxis.max : "auto",
  ];
  const zoomable = !!onZoom && rows.length > 1;
  const pointerTime = (state: any) => {
    const t = Number(state?.activeLabel);
    return state?.activeLabel === undefined || !Number.isFinite(t) ? undefined : t;
  };
  const zoomHandlers = zoomable
    ? {
        onMouseDown: (state: any) => { const t = pointerTime(state); if (t !== undefined) setSelection({ from: t, to: t }); },
        onMouseMove: (state: any) => { const t = pointerTime(state); if (t !== undefined) setSelection((s) => (s ? { ...s, to: t } : s)); },
        onMouseUp: () => {
          if (selection) {
            const from = Math.min(selection.from, selection.to);
            const to = Math.max(selection.from, selection.to);
            if (to > from) onZoom!(from, to);
          }
          setSelection(null);
        },
        onMouseLeave: () => setSelection(null),
      }
    : {};

  return (
    <div ref={boxRef} className={`relative h-full w-full min-h-0 min-w-0 ${zoomable ? "cursor-crosshair select-none" : ""}`} dir="ltr">
      {/* Loaded, but a refresh of some series failed: keep the last data on screen and say so. */}
      {errored.length > 0 && rows.length > 0 && (
        <span
          className="absolute top-0 end-0 z-10 inline-flex items-center gap-1 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] text-destructive"
          title={errorText}
        >
          <TriangleAlert className="h-3 w-3" />{T.partlyFailed[lang]}
        </span>
      )}
      {box && (
        <AreaChart width={box.width} height={box.height} data={rows} margin={{ top: 6, right: 12, bottom: 0, left: 0 }} {...zoomHandlers}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[start, end]}
            allowDataOverflow
            tickFormatter={fmtTimeTick(span, timeZone)}
            tick={AXIS_TEXT}
            tickLine={false}
            axisLine={{ stroke: "hsl(var(--border))" }}
            minTickGap={16}
            height={24}
          />
          <YAxis
            width={yLabel ? 58 : 44}
            domain={yDomain}
            allowDataOverflow={yDomain.some((v) => v !== "auto")}
            tick={AXIS_TEXT}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => compactNumber.format(v)}
            label={yLabel ? { value: yLabel, angle: -90, position: "insideLeft", style: { textAnchor: "middle" }, ...AXIS_TEXT } : undefined}
          />
          <RTooltip
            labelFormatter={(v) => fmtDateTime(Number(v), timeZone)}
            formatter={(value: any, _name: any, item: any) => {
              const s = series.find((x) => x.id === item?.dataKey);
              return [`${value}${s?.unit ? ` ${s.unit}` : ""}`, s?.label ?? ""];
            }}
            contentStyle={{ fontSize: 12, borderRadius: 8, background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))" }}
          />
          {showLegend && <Legend verticalAlign="top" height={22} iconSize={8} wrapperStyle={{ fontSize: 11 }} />}
          {/* While the first response is on its way the chart is simply empty, not "no data". */}
          {!loading && noDataSpans(times, start, end).map(([x1, x2]) => (
            <ReferenceArea
              key={`${x1}-${x2}`}
              {...NO_DATA_FILL}
              x1={x1}
              x2={x2}
              ifOverflow="hidden"
              zIndex={0}
              label={span && (x2 - x1) / span > 0.15 ? { value: T.noDataShort[lang], position: "center" as const, ...AXIS_TEXT } : undefined}
            />
          ))}
          {selection && selection.from !== selection.to && (
            <ReferenceArea
              {...SELECTION_FILL}
              x1={Math.min(selection.from, selection.to)}
              x2={Math.max(selection.from, selection.to)}
              ifOverflow="hidden"
              zIndex={0}
            />
          )}
          {/* extendDomain keeps a limit in view while the data is far below it. */}
          {(options.thresholds ?? []).map((th, i) => (
            <ReferenceLine
              key={`threshold-${i}`}
              y={th.value}
              stroke={th.color}
              strokeDasharray="6 4"
              ifOverflow="extendDomain"
              label={{ value: th.label?.trim() || compactNumber.format(th.value), position: "insideTopRight", ...AXIS_TEXT, fill: th.color }}
            />
          ))}
          {series.map((s, i) => {
            const color = SERIES_COLORS[i % SERIES_COLORS.length];
            return (
              <Area
                key={s.id}
                type="monotone"
                dataKey={s.id}
                name={s.label}
                stroke={color}
                fill={color}
                fillOpacity={series.length > 1 ? 0.06 : 0.12}
                strokeWidth={1.75}
                dot={rows.length === 1}
                connectNulls
                isAnimationActive={false}
              />
            );
          })}
        </AreaChart>
      )}
    </div>
  );
}
