"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Setup } from "./setup-links";

// The last verb practice set up on this device in each course, so the next one starts
// from it. (Spanish keeps the key it had before there were other courses.)
const storeFor = (courseId: string) => (courseId === "es_for_en" ? "verbs-setup" : `verbs-setup:${courseId}`);

const noSubscribe = () => () => {};
const readRaw = (courseId: string) => {
  try {
    return localStorage.getItem(storeFor(courseId));
  } catch {
    return null;
  }
};

// The last practice set up on this device (null on the server, and until there is one).
export function useSavedSetup(courseId: string): Setup | null {
  const raw = useSyncExternalStore(noSubscribe, () => readRaw(courseId), () => null);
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

export function saveSetup(courseId: string, setup: Setup) {
  try {
    localStorage.setItem(storeFor(courseId), JSON.stringify(setup));
  } catch {}
}
