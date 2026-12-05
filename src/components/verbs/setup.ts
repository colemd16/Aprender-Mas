"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Setup } from "./setup-links";

// The last verb practice set up on this device, so the next one starts from it.
const STORE = "verbs-setup";

const noSubscribe = () => () => {};
const readRaw = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

// The last practice set up on this device (null on the server, and until there is one).
export function useSavedSetup(): Setup | null {
  const raw = useSyncExternalStore(noSubscribe, readRaw, () => null);
  return useMemo(() => {
    try {
      const s = JSON.parse(raw ?? "null") as Partial<Setup> | null;
      if (!s || !Array.isArray(s.tenses) || !s.tenses.length) return null;
      const verbs = Array.isArray(s.verbs) ? s.verbs.filter((v) => typeof v === "string") : [];
      if (!s.set && !verbs.length) return null;
      return { verbs, set: s.set ?? null, tenses: s.tenses, goal: typeof s.goal === "number" ? s.goal : null };
    } catch {
      return null;
    }
  }, [raw]);
}

export function saveSetup(setup: Setup) {
  try {
    localStorage.setItem(STORE, JSON.stringify(setup));
  } catch {}
}
