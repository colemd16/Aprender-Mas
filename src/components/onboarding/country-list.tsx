"use client";

import { useMemo, useState } from "react";
import { cn } from "@/components/ui/cn";
import { flag, type Country, type CountryCode } from "@/domain/countries";

// Search ignores accents and case: "peru" finds Perú.
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type CountryListCopy = { search: string; suggested: string; all: string; none: (q: string) => string };

// Pick a country: search, the likely ones first (where their language is spoken), then
// every country A to Z. Each row leads with its flag.
export function CountryList({
  countries,
  suggested,
  selected,
  onPick,
  copy,
}: {
  countries: Country[];
  suggested: CountryCode[];
  selected: CountryCode | null;
  onPick: (code: CountryCode) => void;
  copy: CountryListCopy;
}) {
  const [query, setQuery] = useState("");
  const q = fold(query.trim());
  const byCode = useMemo(() => new Map(countries.map((c) => [c.code, c])), [countries]);
  const top = suggested.map((code) => byCode.get(code)).filter((c): c is Country => !!c);
  const found = q ? countries.filter((c) => fold(c.name).includes(q) || c.code.toLowerCase() === q) : null;

  const row = (c: Country) => {
    const on = selected === c.code;
    return (
      <li key={c.code}>
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onPick(c.code)}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3.5 rounded-[18px] px-3.5 py-2.5 text-left transition-[transform,background,color] duration-200 ease-spring active:scale-[0.98]",
            on ? "bg-accent text-white shadow-[0_12px_24px_-12px_rgb(51_70_255/0.6)]" : "hover:bg-white/70",
          )}
        >
          <span aria-hidden="true" className="text-[28px] leading-none">
            {flag(c.code)}
          </span>
          <span className="min-w-0 flex-1 truncate text-base font-semibold">{c.name}</span>
          {on && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12 5 5 9-10" />
            </svg>
          )}
        </button>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex h-12 items-center gap-2 rounded-full border border-white bg-white/75 px-4 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_rgb(51_70_255/0.15)]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="flex-none text-fg-subtle">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <span className="sr-only">{copy.search}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.search}
          autoCorrect="off"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-faint"
        />
      </label>

      {found ? (
        found.length ? (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{found.map(row)}</ul>
        ) : (
          <p className="m-0 px-1 text-[15px] text-fg-muted">{copy.none(query.trim())}</p>
        )
      ) : (
        <>
          {top.length > 0 && (
            <>
              <h3 className="m-0 mt-1 px-1 text-xs font-bold tracking-[0.08em] text-fg-muted uppercase">{copy.suggested}</h3>
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{top.map(row)}</ul>
            </>
          )}
          <h3 className="m-0 mt-2 px-1 text-xs font-bold tracking-[0.08em] text-fg-muted uppercase">{copy.all}</h3>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{countries.map(row)}</ul>
        </>
      )}
    </div>
  );
}
