import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

// The bar across the top of a screen. On phones it stays put under the status bar
// (frosted, so the page scrolls beneath it); on larger screens it's part of the page.
export function TopBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-[env(safe-area-inset-top)] z-40 flex min-h-14 items-center justify-between gap-3 bg-ground/70 px-4 py-2 backdrop-blur-xl backdrop-saturate-150",
        "sm:static sm:min-h-0 sm:border-0 sm:bg-transparent sm:px-8 sm:py-5 sm:backdrop-blur-none",
        className,
      )}
    >
      {children}
    </header>
  );
}

// "‹ Journey" — back to where this screen was opened from. First in the bar on phones,
// where back lives in apps; last on larger screens.
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-1 flex h-10 items-center gap-1 rounded-full border border-white bg-white/70 pr-3.5 pl-2 text-[15px] font-semibold text-fg-soft no-underline shadow-[0_6px_16px_-10px_rgb(20_24_60/0.35)] backdrop-blur-xl transition-[color,transform] duration-200 ease-spring hover:text-fg active:scale-95 sm:order-last sm:ml-0 sm:pl-3.5 sm:text-sm"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="sm:hidden"
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {children}
    </Link>
  );
}
