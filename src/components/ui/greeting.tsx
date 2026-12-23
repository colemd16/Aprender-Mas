"use client";

import { useSyncExternalStore } from "react";
import type { LanguageCode } from "@/domain/languages";
import { TARGET_VOICE } from "@/i18n/target";

const subscribe = () => () => {};

// "Buenos días." by the viewer's own clock, in the language they're learning — so it's
// worked out in the browser, after the page arrives; the server sends a plain "Hola."
export function Greeting({ lang, className }: { lang: LanguageCode; className?: string }) {
  const hour = useSyncExternalStore(
    subscribe,
    () => new Date().getHours(),
    () => null,
  );
  const g = TARGET_VOICE[lang].greeting;
  const text = hour === null ? g.hello : hour < 12 ? g.morning : hour < 19 ? g.afternoon : g.evening;
  return (
    <h1 lang={lang} className={className}>
      {text}
    </h1>
  );
}
