"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/locale";

const subscribe = () => () => {};

// A session's date and time in the viewer's own time zone (rendered in the browser).
export function SessionDate({ iso }: { iso: string }) {
  const intl = INTL_LOCALE[useLocale()];
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  if (!ready) return <span>&nbsp;</span>;
  const d = new Date(iso);
  return (
    <time dateTime={iso}>
      {d.toLocaleDateString(intl, { weekday: "short", month: "short", day: "numeric" })} · {d.toLocaleTimeString(intl, { hour: "numeric", minute: "2-digit" })}
    </time>
  );
}
