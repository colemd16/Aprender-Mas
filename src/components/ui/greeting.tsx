"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// "Buenos días." by the viewer's own clock — so it's worked out in the browser, after the
// page arrives; the server sends a plain "Hola."
export function Greeting({ className }: { className?: string }) {
  const hour = useSyncExternalStore(
    subscribe,
    () => new Date().getHours(),
    () => null,
  );
  const text = hour === null ? "Hola." : hour < 12 ? "Buenos días." : hour < 19 ? "Buenas tardes." : "Buenas noches.";
  return (
    <h1 lang="es" className={className}>
      {text}
    </h1>
  );
}
