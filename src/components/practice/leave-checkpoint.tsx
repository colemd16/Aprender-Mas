"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useT } from "@/i18n/client";

// Asks before a checkpoint is thrown away.
export function LeaveCheckpoint({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onStay} title={t.practice.leaveTitle}>
      <p className="m-0 leading-relaxed text-fg-soft">{t.practice.leaveBody}</p>
      <div className="flex flex-col gap-2.5 sm:flex-row-reverse sm:justify-start">
        <Button variant="primary" autoFocus onClick={onStay}>
          {t.practice.stay}
        </Button>
        <Button variant="ghost" className="text-bad hover:text-bad" onClick={onLeave}>
          {t.practice.leave}
        </Button>
      </div>
    </Sheet>
  );
}

// While `active`, going back asks first (`onBack`), and so does closing or refreshing the
// tab, in the browser's own words.
export function useStayPut(active: boolean, id: string, onBack: () => void) {
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });

  useEffect(() => {
    if (!active) return;
    // An extra history entry for the same page: going back uses that one up, not the page.
    const guard = () => {
      if (window.history.state?.stayPut !== id) window.history.pushState({ stayPut: id }, "");
    };
    const onPop = () => {
      guard();
      back.current();
    };
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    guard();
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [active, id]);
}
