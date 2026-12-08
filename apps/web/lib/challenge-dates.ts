"use client";

import { useEffect, useState } from "react";

import { PANEL_URL } from "@/lib/panel";

/* ------------------------------------------------------------------ */
/* When the AIoT challenge runs. Tehran time is UTC+3:30 all year.     */
/*                                                                    */
/*   25 Azar 1405 (16 Dec 2026)  the home page hero announces it       */
/*   5 Dey 1405, Saturday        the challenge opens, points count     */
/*   11 Dey 1405, Friday 23:59   the challenge closes                  */
/*                                                                    */
/* Before it opens, the landing collects reminder sign-ups; there is  */
/* no early access.                                                   */
/* ------------------------------------------------------------------ */

export const CHALLENGE_ANNOUNCE_AT = Date.parse("2026-12-15T20:30:00Z"); // 25 Azar 00:00 Tehran
export const CHALLENGE_START_AT = Date.parse("2026-12-25T20:30:00Z"); // 5 Dey 00:00 Tehran
export const CHALLENGE_END_AT = Date.parse("2027-01-01T20:30:00Z"); // 12 Dey 00:00 Tehran, so 11 Dey 23:59 is the last minute

export type ChallengePhase = "before" | "live" | "ended";

export function challengePhase(now: number): ChallengePhase {
  if (now < CHALLENGE_START_AT) return "before";
  if (now < CHALLENGE_END_AT) return "live";
  return "ended";
}

/* The pages are built ahead of time, so the date has to be read in the
   browser. Until it is (the first render, which must match the built HTML)
   this returns null; callers render their pre-launch state and hide
   anything that would visibly jump. Checked every minute so a page left open
   across midnight on 5 Dey moves on by itself. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export const PANEL_CHALLENGE_URL = `${PANEL_URL}/Home/challenge`;
