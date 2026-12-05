"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { cn } from "./cn";

const icon = (paths: ReactNode) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const TABS = [
  { href: "/", label: "home" as const, match: (p: string) => p === "/", icon: icon(<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />) },
  {
    href: "/journey",
    label: "journey" as const,
    match: (p: string, fromReview: boolean) => p.startsWith("/journey") || p.startsWith("/steps") || (p.startsWith("/sessions") && !fromReview),
    icon: icon(
      <>
        <circle cx="6" cy="19" r="2" />
        <circle cx="18" cy="5" r="2" />
        <path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16" />
      </>,
    ),
  },
  {
    href: "/verbs",
    label: "verbs" as const,
    match: (p: string) => p.startsWith("/verbs"),
    icon: icon(
      <>
        <path d="m12 3 9 5-9 5-9-5z" />
        <path d="m3 13 9 5 9-5" />
      </>,
    ),
  },
  {
    href: "/review",
    label: "review" as const,
    match: (p: string, fromReview: boolean) => p.startsWith("/review") || (p.startsWith("/sessions") && fromReview),
    icon: icon(
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </>,
    ),
  },
];

// Focused flows (a practice session, a verb challenge) and sign-in get the whole screen.
const HIDDEN = [/^\/login/, /^\/welcome/, /^\/practice\//, /^\/verbs\/(practice|start)/];

// The floating liquid-glass tab bar. A lens of brighter glass sits under the current
// tab and flows to the next one when tapped — its leading edge first, the trailing edge
// catching up — before the new screen has even arrived.
export function TabBar() {
  const t = useT();
  const pathname = usePathname();
  // A session opened from the Review tab belongs to Review; one opened in the journey, to Journey.
  const fromReview = useSearchParams().get("from") === "review";
  const [tapped, setTapped] = useState<{ index: number; on: string } | null>(null);
  const routeIndex = TABS.findIndex((t) => t.match(pathname, fromReview));
  // A tap moves the lens at once; once the route changes, the route decides.
  const index = tapped && tapped.on === pathname ? tapped.index : routeIndex;

  // Which way the lens last moved, for which edge leads.
  const [shown, setShown] = useState(index);
  const [from, setFrom] = useState(index);
  if (index !== shown) {
    setFrom(shown);
    setShown(index);
  }

  if (HIDDEN.some((re) => re.test(pathname))) return null;
  const forward = index >= from;
  const lag = (lead: boolean) => (lead ? "0ms" : "90ms");

  return (
    <>
      {/* Room at the end of every page, so nothing is left hidden under the bar. */}
      <div aria-hidden="true" className="h-[104px] flex-none" />
      <nav
        data-tabbar
        aria-label={t.tabs.main}
        className="liquid fixed bottom-[calc(env(safe-area-inset-bottom)+14px)] left-1/2 z-50 grid h-16 w-[min(calc(100%-32px),400px)] -translate-x-1/2 grid-cols-4 rounded-full p-1.5"
      >
        {index >= 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 rounded-full bg-white/90 shadow-[0_4px_14px_rgb(20_24_60/0.12),inset_0_1px_1px_#fff,inset_0_-2px_4px_rgb(51_70_255/0.08)]"
            style={{
              left: `calc(6px + ${index} * (100% - 12px) / 4)`,
              right: `calc(6px + ${3 - index} * (100% - 12px) / 4)`,
              transition: `left 0.6s var(--ease-liquid) ${lag(!forward)}, right 0.6s var(--ease-liquid) ${lag(forward)}`,
            }}
          />
        )}
        {TABS.map((tab, i) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={i === routeIndex ? "page" : undefined}
            onClick={() => setTapped({ index: i, on: pathname })}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold no-underline transition-[color,transform] duration-300 ease-spring active:scale-90",
              i === index ? "text-accent" : "text-[#4a5061] hover:text-fg",
            )}
          >
            {tab.icon}
            {t.tabs[tab.label]}
          </Link>
        ))}
      </nav>
    </>
  );
}
