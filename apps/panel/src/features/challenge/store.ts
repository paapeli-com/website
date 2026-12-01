import { useSyncExternalStore } from "react";
import { useActiveWorkspaceId } from "@paapeli/brand/workspace";
import { solutionPath } from "@paapeli/brand/config";
import { IS_STAGING } from "@/shared/config";

/* The AIoT challenge ("from sensor to dashboard"), as the panel sees it.

   The campaign service lives in cloud-management and is not built yet, so
   this is a mock store, like the Cloud Server pages use: every workspace's
   state sits in localStorage and a "preview" switch on the challenge page
   moves it between the states the real API will return. The shapes below
   are the ones GET /api/campaigns/v1/workspaces/{ws}/campaigns answers with;
   swapping the mock for that query should leave the components unchanged.

   Staging only. Production shows nothing until the service exists: a
   campaign card with invented points would read as the user's real
   progress, and a discount code nobody can redeem is worse than none. */
export const CHALLENGE_ENABLED = IS_STAGING;

export const CHALLENGE_KEY = "aiot-sensor-to-dashboard";
export const CHALLENGE_PATH = "/Home/challenge";
export const MAX_POINTS = 120;
export const THRESHOLDS = [60, 120] as const;

export type StepKey = "first_telemetry" | "dashboard_chart" | "other_day" | "second_metric" | "alarm_raised";

export interface StepDef {
  key: StepKey;
  pointsReal: number;
  pointsVirtual: number;
  /** Where the step is done, inside the product. Null: nothing to open. */
  path: string | null;
}

const FACTORY = solutionPath("SmartFactory");

export const STEPS: StepDef[] = [
  { key: "first_telemetry", pointsReal: 30, pointsVirtual: 15, path: `${FACTORY}/devices` },
  { key: "dashboard_chart", pointsReal: 30, pointsVirtual: 15, path: `${FACTORY}/dashboard` },
  { key: "other_day", pointsReal: 20, pointsVirtual: 10, path: null },
  { key: "second_metric", pointsReal: 20, pointsVirtual: 10, path: `${FACTORY}/dashboard` },
  { key: "alarm_raised", pointsReal: 20, pointsVirtual: 10, path: `${FACTORY}/alarms` },
];

export type RewardKey = "aiot_basic_80" | "ai_inference_50";
/** locked: not reached · claimable: reached, no code yet · issued: code held · waiting_sale: code held, the product is not on sale yet */
export type RewardStatus = "locked" | "claimable" | "issued" | "waiting_sale";

export interface RewardView {
  key: RewardKey;
  threshold: number;
  percent: number;
  status: RewardStatus;
  /** ISO date; set once a code is issued. */
  expiresAt: string | null;
  /** The discount code, once issued. Shown in full so it can be copied. */
  code: string | null;
  needsPhone: boolean;
}

export interface StepView extends StepDef {
  done: boolean;
  earned: number;
  viaVirtual: boolean;
}

/** Which state a workspace is in. Mirrors what the server would compute. */
export type Preview = "not_started" | "not_invited" | "p0" | "p30" | "p60" | "virtual60" | "p120";
export const PREVIEWS: Preview[] = ["not_started", "not_invited", "p0", "p30", "p60", "virtual60", "p120"];

export interface ChallengeView {
  key: string;
  enrolled: boolean;
  /** False while access is allowlist-only and this user was not selected. */
  invited: boolean;
  points: number;
  maxPoints: number;
  /** Every point so far came from a virtual device. */
  virtualOnly: boolean;
  deviceName: string | null;
  steps: StepView[];
  rewards: RewardView[];
  /** The first step not yet done, if any. */
  next: StepView | null;
}

interface Saved {
  preview: Preview;
  claimed: Partial<Record<RewardKey, string>>;
}

const storageKey = (ws: string) => `challenge_mock:${CHALLENGE_KEY}:${ws}`;
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; saved: Saved }>();

function read(ws: string): Saved {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey(ws));
  } catch {
    /* private window: falls back to the default below */
  }
  const hit = cache.get(ws);
  if (hit && hit.raw === raw) return hit.saved;
  let saved: Saved = { preview: "not_started", claimed: {} };
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Saved;
      if (PREVIEWS.includes(parsed.preview)) saved = { preview: parsed.preview, claimed: parsed.claimed ?? {} };
    } catch {
      /* unreadable: start over */
    }
  }
  cache.set(ws, { raw, saved });
  return saved;
}

function write(ws: string, saved: Saved) {
  try {
    window.localStorage.setItem(storageKey(ws), JSON.stringify(saved));
  } catch {
    /* not persisted; the session still sees it through the cache */
    cache.set(ws, { raw: JSON.stringify(saved), saved });
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("challenge_mock:")) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/* The step set each preview has finished, and with which kind of device. */
const DONE: Record<Preview, { count: number; virtual: boolean }> = {
  not_started: { count: 0, virtual: false },
  not_invited: { count: 0, virtual: false },
  p0: { count: 0, virtual: false },
  p30: { count: 1, virtual: false },
  p60: { count: 2, virtual: false },
  virtual60: { count: 5, virtual: true },
  p120: { count: 5, virtual: false },
};

/* The 120 reward is issued like the 60 one: a code that lasts 3 months from
   the day it is issued. */
const AI_INFERENCE_ON_SALE = true;

/* A stable sample code per workspace and reward. The campaign service will
   return the real one in the same field. */
function sampleCode(prefix: string, seed: string): string {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[(h >>> (i * 5)) & 31];
  }
  return `${prefix}-${out}`;
}

function build(saved: Saved, ws: string): ChallengeView {
  const { preview, claimed } = saved;
  const { count, virtual } = DONE[preview];
  const steps: StepView[] = STEPS.map((def, i) => {
    const done = i < count;
    return { ...def, done, viaVirtual: done && virtual, earned: done ? (virtual ? def.pointsVirtual : def.pointsReal) : 0 };
  });
  const points = steps.reduce((sum, s) => sum + s.earned, 0);
  const reward = (key: RewardKey, threshold: number, percent: number, days: number, onSale: boolean): RewardView => {
    const issuedAt = claimed[key];
    const expiresAt = issuedAt ? new Date(Date.parse(issuedAt) + days * 864e5).toISOString() : null;
    const status: RewardStatus =
      points < threshold ? "locked" : !issuedAt ? "claimable" : onSale ? "issued" : "waiting_sale";
    const code = issuedAt ? sampleCode(key === "aiot_basic_80" ? "AIOT80" : "AI50", `${ws}:${key}`) : null;
    return { key, threshold, percent, status, expiresAt: onSale ? expiresAt : null, code, needsPhone: true };
  };
  return {
    key: CHALLENGE_KEY,
    enrolled: preview !== "not_started" && preview !== "not_invited",
    invited: preview !== "not_invited",
    points,
    maxPoints: MAX_POINTS,
    virtualOnly: count > 0 && virtual,
    deviceName: count > 0 ? (virtual ? "virtual-temperature-1" : "demo-esp32") : null,
    steps,
    rewards: [reward("aiot_basic_80", 60, 80, 14, true), reward("ai_inference_50", 120, 50, 90, AI_INFERENCE_ON_SALE)],
    next: steps.find((s) => !s.done) ?? null,
  };
}

export function useChallenge() {
  const ws = useActiveWorkspaceId() ?? "";
  const saved = useSyncExternalStore(subscribe, () => read(ws));
  const view = build(saved, ws);
  return {
    enabled: CHALLENGE_ENABLED && !!ws,
    workspaceId: ws,
    preview: saved.preview,
    view,
    setPreview: (preview: Preview) => write(ws, { preview, claimed: saved.claimed }),
    enroll: () => write(ws, { ...saved, preview: "p0" }),
    claim: (key: RewardKey) => write(ws, { ...saved, claimed: { ...saved.claimed, [key]: new Date().toISOString() } }),
  };
}

/* The strip on a product overview can be closed; it stays closed for this
   campaign on this browser. The header pill still leads to the page. */
const stripKey = `challenge_strip_closed:${CHALLENGE_KEY}`;
let stripClosed = (() => {
  try {
    return window.localStorage.getItem(stripKey) === "1";
  } catch {
    return false;
  }
})();
const stripListeners = new Set<() => void>();

export function useStripClosed(): [boolean, () => void] {
  const closed = useSyncExternalStore(
    (l) => {
      stripListeners.add(l);
      return () => stripListeners.delete(l);
    },
    () => stripClosed,
  );
  const close = () => {
    stripClosed = true;
    try {
      window.localStorage.setItem(stripKey, "1");
    } catch {
      /* closed for this session only */
    }
    stripListeners.forEach((l) => l());
  };
  return [closed, close];
}
