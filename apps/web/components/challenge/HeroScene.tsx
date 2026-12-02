"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { BellRing, Send } from "lucide-react";

import type { ChallengeCopy } from "@/lib/aiot-challenge";
import { cn } from "@/lib/utils";

import board from "@/src/assets/aiot-challenge-board.jpg";

/* ------------------------------------------------------------------ */
/* The challenge in one picture: an ESP32 on the left, a slice of a    */
/* Paapeli dashboard beside it, and a reading that travels between     */
/* them along the hero's own grid lines. When it arrives, the          */
/* temperature chart gains a point.                                    */
/*                                                                    */
/* The route is measured, not drawn by hand: both ends are snapped to  */
/* the nearest grid line of the section, so it stays on the grid at    */
/* every width, and runs downwards where the two stack on a phone.     */
/*                                                                    */
/* It plays a few readings when first seen and then rests. After that  */
/* the visitor sends the readings. The numbers are made up, and the    */
/* "sample data" label says so at all times.                           */
/* ------------------------------------------------------------------ */

/** The grid's pitch in pixels. The hero paints its background with the same value. */
export const GRID = 48;

const START = [23.8, 24.3, 24.1, 24.7, 25.2, 25.0];
/** Played once on arrival. */
const INTRO = [25.6, 26.1, 25.8];
/** Sent by the visitor, round and round: climbs past the limit and settles. */
const SENT = [26.9, 28.1, 29.3, 30.8, 29.0, 27.2, 25.9, 25.1];
const LIMIT = 30;
const KEEP = 12;

const TRAVEL_MS = 1300;
const PAUSE_MS = 1500;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Grid lines are one pixel wide, so a line's middle sits half a pixel in. */
const snap = (v: number) => Math.round(v / GRID) * GRID + 0.5;

/** Goes inside the hero's <section>, whose grid the readings travel on. */
export function HeroScene({
  copy,
  language,
}: {
  copy: ChallengeCopy["demo"];
  language: string;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const dashRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const frame = useRef(0);
  const timer = useRef(0);
  const flying = useRef(false);
  const sentCount = useRef(0);
  const started = useRef(false);

  const [route, setRoute] = useState("");
  const [points, setPoints] = useState(START);
  const [busy, setBusy] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const host = dashRef.current?.closest("section");
    if (!host) return;
    const measure = () => {
      const b = boardRef.current?.getBoundingClientRect();
      const d = dashRef.current?.getBoundingClientRect();
      if (!b || !d) return;
      const o = host.getBoundingClientRect();
      if (d.left > b.right) {
        // Side by side: out of the pins, across the gap, into the chart.
        const y1 = snap(b.top - o.top + b.height * 0.36);
        const y2 = snap(d.top - o.top + d.height * 0.6);
        const x = snap((b.right + d.left) / 2 - o.left);
        setRoute(`M${b.right - o.left - 26} ${y1} H${x} V${y2} H${d.left - o.left}`);
      } else {
        // Stacked: straight down the line nearest the middle.
        const x = snap(b.left - o.left + b.width / 2);
        setRoute(`M${x} ${b.bottom - o.top - 26} V${d.top - o.top}`);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    // The cards too: a font arriving late moves them without resizing the hero.
    [host, boardRef.current, dashRef.current].forEach((el) => el && observer.observe(el));
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, []);

  const send = useCallback((value: number, then?: () => void) => {
    const arrive = () => {
      flying.current = false;
      setBusy(false);
      setPoints((prev) => [...prev, value].slice(-KEEP));
      then?.();
    };
    const path = pathRef.current;
    const dot = dotRef.current;
    if (flying.current) return;
    if (!path || !dot || !path.getTotalLength() || reducedMotion()) {
      arrive();
      return;
    }
    flying.current = true;
    setBusy(true);
    const length = path.getTotalLength();
    let from = 0;
    const step = (now: number) => {
      from ||= now;
      const k = Math.min(1, (now - from) / TRAVEL_MS);
      const at = path.getPointAtLength(length * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
      dot.setAttribute("transform", `translate(${at.x} ${at.y})`);
      dot.style.opacity = k < 1 ? "1" : "0";
      if (k < 1) frame.current = requestAnimationFrame(step);
      else arrive();
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  // A few readings the first time it is seen, then the scene rests.
  useEffect(() => {
    const el = dashRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        observer.disconnect();
        if (reducedMotion()) return;
        const play = (i: number) => {
          if (i >= INTRO.length) return;
          timer.current = window.setTimeout(() => send(INTRO[i], () => play(i + 1)), PAUSE_MS);
        };
        play(0);
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
      flying.current = false;
    };
  }, [send]);

  const sendOne = () => {
    if (flying.current) return;
    // The visitor has taken over: the opening run stops here.
    started.current = true;
    window.clearTimeout(timer.current);
    send(SENT[sentCount.current++ % SENT.length]);
  };

  const last = points[points.length - 1];
  const alarm = last > LIMIT;
  const locale = language === "fa" ? "fa-IR" : language === "ar" ? "ar-EG" : "en-US";
  const reading = last.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <>
      {/* Over the whole hero, in its pixels, so the route lies on its grid. */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full" fill="none">
        <path ref={pathRef} d={route} stroke="#ff7900" strokeOpacity="0.6" strokeWidth="1" />
        <g ref={dotRef} style={{ opacity: 0 }}>
          <circle r="11" fill="#ff7900" fillOpacity="0.18" />
          <circle r="4.5" fill="#ff9a4d" />
        </g>
      </svg>

      {/* Left to right in every language: the board always comes first. */}
      <div dir="ltr" className="mx-auto grid w-full max-w-md items-center gap-12 sm:max-w-2xl sm:grid-cols-[0.8fr_1fr] sm:gap-20 xl:gap-24">
        <div
          ref={boardRef}
          className="relative mx-auto aspect-[4/3] w-full overflow-hidden [clip-path:polygon(0_0,100%_0,100%_86%,86%_100%,0_100%)] sm:aspect-[3/4]"
        >
          <Image src={board} alt="ESP32" priority sizes="(max-width: 640px) 90vw, 300px" className="h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0a1424]/80 via-transparent to-transparent" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 font-mono text-xs text-white/85">
            <span className={cn("size-2 rounded-full transition-colors", busy ? "bg-primary shadow-[0_0_10px_2px_rgba(255,121,0,0.8)]" : "bg-white/30")} />
            ESP32
          </span>
        </div>

        <div ref={dashRef} dir={language === "en" ? "ltr" : "rtl"} className="relative border border-white/15 bg-[#101d33] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-white/70">{copy.metric}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                <bdi dir="ltr">{reading} °C</bdi>
              </p>
            </div>
            <span className="shrink-0 border border-white/20 px-2 py-1 text-xs text-white/75">{copy.sample}</span>
          </div>

          <Chart points={points} limitLabel={copy.limit} locale={locale} />

          {/* Its line is always there, so the card keeps its height when the alarm shows. */}
          <p role="status" className="mt-2 flex h-6 items-center gap-1.5 text-sm font-semibold text-red-300">
            {alarm && <><BellRing className="size-4 shrink-0" />{copy.alarm}</>}
          </p>
          <button
            type="button"
            onClick={sendOne}
            aria-disabled={busy}
            className={cn(
              "mt-2 inline-flex min-h-10 items-center gap-2 border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              busy && "opacity-60",
            )}
          >
            <Send className="size-4 rtl:-scale-x-100" />
            {copy.send}
          </button>
        </div>
      </div>
    </>
  );
}

const W = 300;
const H = 132;
const MIN = 22;
const MAX = 32;
const y = (v: number) => H - ((v - MIN) / (MAX - MIN)) * H;

/* Points keep their pitch, so a new one arrives at the right edge and the
   oldest leaves at the left, as on a live dashboard. */
function Chart({ points, limitLabel, locale }: { points: number[]; limitLabel: string; locale: string }) {
  const pitch = (W - 12) / (KEEP - 1);
  const at = points.map((v, i) => [6 + i * pitch, y(v)] as const);
  const [lastX, lastY] = at[at.length - 1];
  const line = at.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const hot = points[points.length - 1] > LIMIT;

  return (
    <div dir="ltr" className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" aria-hidden>
        {[24, 26, 28].map((v) => (
          <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="#fff" strokeOpacity="0.08" />
        ))}
        <line x1="0" x2={W} y1={y(LIMIT)} y2={y(LIMIT)} stroke="#f87171" strokeWidth="1.2" strokeDasharray="5 4" />
        <path d={`${line} L${lastX} ${H} L6 ${H} Z`} fill="#ff7900" fillOpacity="0.1" />
        <path d={line} fill="none" stroke="#ff9a4d" strokeWidth="2.2" strokeLinejoin="round" />
        {at.map(([px, py], i) => <circle key={i} cx={px} cy={py} r="2.4" fill="#ff9a4d" />)}
        {/* Keyed by the reading, so each arrival plays its own pulse. */}
        <circle key={`${points.length}-${points.join()}`} cx={lastX} cy={lastY} r="4.5" fill={hot ? "#f87171" : "#ff7900"}>
          <animate attributeName="r" from="11" to="4.5" dur="0.5s" fill="freeze" />
        </circle>
      </svg>
      <p className="mt-2 flex items-center gap-2 text-xs text-white/65">
        <span className="w-4 border-t border-dashed border-red-400" />
        <bdi>{limitLabel} <bdi dir="ltr">{LIMIT.toLocaleString(locale)} °C</bdi></bdi>
      </p>
    </div>
  );
}
