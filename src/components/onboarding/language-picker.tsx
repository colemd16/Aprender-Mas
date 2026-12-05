"use client";

import { useState, useTransition } from "react";
import { startLearning } from "@/app/settings/actions";
import { cn } from "@/components/ui/cn";
import { Mark } from "@/components/ui/wordmark";
import { flag, SPOKEN_IN, type Country, type CountryCode } from "@/domain/countries";
import { coursesFor, LANGUAGE_CODES, LANGUAGES, languageName, type LanguageCode } from "@/domain/languages";
import { CountryList, type CountryListCopy } from "./country-list";

// After the first question, everything is in the language they just said they speak.
const COPY: Record<
  LanguageCode,
  { country: string; countryHint: string; list: CountryListCopy; title: string; hint: string; soon: string; none: string; start: string; next: string; back: string; pick: string; pickCountry: string }
> = {
  en: {
    country: "Where are you from?",
    countryHint: "Your flag goes on your profile.",
    list: { search: "Find your country", suggested: "Suggested", all: "All countries", none: (q) => `No country matches “${q}”.` },
    title: "What do you want to learn?",
    hint: "Pick a language. You can add more later in Settings.",
    soon: "Coming soon",
    none: "We're still building the courses for English speakers. Check back soon!",
    start: "Start learning",
    next: "Next",
    back: "Back",
    pick: "Pick a language",
    pickCountry: "Pick your country",
  },
  es: {
    country: "¿De dónde eres?",
    countryHint: "Tu bandera aparece en tu perfil.",
    list: { search: "Busca tu país", suggested: "Sugeridos", all: "Todos los países", none: (q) => `Ningún país coincide con “${q}”.` },
    title: "¿Qué quieres aprender?",
    hint: "Elige un idioma. Puedes agregar más después en Ajustes.",
    soon: "Muy pronto",
    none: "Todavía estamos preparando el curso de inglés. ¡Vuelve pronto!",
    start: "Empezar",
    next: "Siguiente",
    back: "Atrás",
    pick: "Elige un idioma",
    pickCountry: "Elige tu país",
  },
};

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// A big language card: its greeting large behind its name.
function LanguageCard({
  code,
  label,
  sub,
  selected,
  disabled,
  badge,
  onClick,
  delay,
}: {
  code: LanguageCode;
  label: string;
  sub?: string;
  selected: boolean;
  disabled?: boolean;
  badge?: string;
  onClick: () => void;
  delay: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "relative flex h-[112px] w-full animate-rise cursor-pointer items-end overflow-hidden rounded-[28px] p-5 text-left transition-[transform,background,color,box-shadow] duration-300 ease-spring active:scale-[0.97] disabled:cursor-default disabled:active:scale-100",
        selected ? "bg-accent text-white shadow-[0_22px_44px_-14px_rgb(51_70_255/0.6)]" : "glass-subtle text-fg",
        disabled && "opacity-60",
      )}
    >
      <span
        aria-hidden="true"
        lang={code}
        className={cn(
          "absolute -top-3 -right-2 text-[88px] leading-none font-extrabold tracking-[-0.06em] transition-colors duration-300",
          selected ? "text-white/15" : "text-accent/10",
        )}
      >
        {LANGUAGES[code].hello}
      </span>
      <span className="relative flex flex-1 flex-col gap-0.5">
        <span lang={code} className="text-[26px] leading-none font-extrabold tracking-[-0.03em]">
          {label}
        </span>
        {sub && <span className={cn("text-sm font-medium", selected ? "text-white/80" : "text-fg-muted")}>{sub}</span>}
      </span>
      {badge && <span className="relative flex-none rounded-full bg-ink/8 px-2.5 py-1 text-[11px] font-bold tracking-[0.06em] text-fg-soft uppercase">{badge}</span>}
    </button>
  );
}

const STEPS = 3;

// The first thing a new account sees: the language they speak, where they're from, then
// which language to learn. A course is a pair (speaks → learns), so the last step only
// offers what exists for their language.
export function LanguagePicker({
  countries,
  initial,
}: {
  countries: Record<LanguageCode, Country[]>;
  initial: { native: LanguageCode | null; country: CountryCode | null };
}) {
  const [native, setNative] = useState<LanguageCode | null>(initial.native);
  const [country, setCountry] = useState<CountryCode | null>(initial.country);
  const readyFor = (code: LanguageCode) => coursesFor(code).filter((c) => c.available);
  // The only course for them is picked for them; otherwise they choose.
  const onlyCourse = (code: LanguageCode | null) => {
    const open = code ? readyFor(code) : [];
    return open.length === 1 ? open[0].to : null;
  };
  const [learn, setLearn] = useState<LanguageCode | null>(onlyCourse(initial.native));
  // Someone sent back here (say, after changing the language they speak) picks up where they are.
  const [step, setStep] = useState(initial.native ? (initial.country ? 2 : 1) : 0);
  const [forward, setForward] = useState(true);
  const [pending, startTransition] = useTransition();
  const go = (to: number) => {
    setForward(to > step);
    setStep(to);
    window.scrollTo({ top: 0 });
  };
  // A beat to see the choice light up, then on.
  const goSoon = (to: number) => window.setTimeout(() => go(to), 260);

  const copy = native ? COPY[native] : COPY.en;
  const courses = native ? coursesFor(native) : [];
  const ready = native ? readyFor(native) : [];

  return (
    <div className="mx-auto flex min-h-app w-full max-w-[560px] flex-col">
      <header className="sticky top-[env(safe-area-inset-top)] z-30 flex items-center justify-between gap-3 bg-ground/75 px-5 pt-3 pb-3 backdrop-blur-xl sm:px-8 sm:pt-6">
        {step === 0 ? (
          <span className="flex h-11 items-center gap-2.5 text-[17px] font-extrabold tracking-[-0.02em]">
            <Mark /> morph
          </span>
        ) : (
          <button
            type="button"
            onClick={() => go(step - 1)}
            aria-label={copy.back}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-white bg-white/70 text-fg-soft shadow-[0_6px_16px_-10px_rgb(20_24_60/0.35)] transition-transform duration-200 ease-spring active:scale-90"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        )}
        <div aria-hidden="true" className="flex w-28 gap-1.5">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/15">
              <span className={cn("block h-full rounded-full bg-accent transition-[width] duration-500 ease-liquid", i <= step ? "w-full" : "w-0")} />
            </span>
          ))}
        </div>
      </header>

      <main key={step} className={cn("flex flex-1 flex-col gap-6 px-5 pt-6 pb-36 sm:px-8", forward ? "animate-step-forward" : "animate-step-back")}>
        {step === 0 && (
          <>
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[44px]">What language do you speak?</h1>
              <p lang="es" className="m-0 text-[17px] font-semibold text-fg-muted">
                ¿Qué idioma hablas?
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {LANGUAGE_CODES.map((code, i) => (
                <LanguageCard
                  key={code}
                  code={code}
                  label={LANGUAGES[code].native}
                  sub={LANGUAGES[code].native === LANGUAGES[code].name ? undefined : LANGUAGES[code].name}
                  selected={native === code}
                  onClick={() => {
                    setNative(code);
                    setLearn(onlyCourse(code));
                    goSoon(1);
                  }}
                  delay={80 + i * 60}
                />
              ))}
            </div>
          </>
        )}

        {step === 1 && native && (
          <>
            <div lang={native} className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[44px]">{copy.country}</h1>
              <p className="m-0 text-[15px] text-fg-muted">{copy.countryHint}</p>
            </div>
            <div lang={native}>
              <CountryList
                countries={countries[native]}
                suggested={SPOKEN_IN[native]}
                selected={country}
                onPick={(code) => {
                  setCountry(code);
                  goSoon(2);
                }}
                copy={copy.list}
              />
            </div>
          </>
        )}

        {step === 2 && native && (
          <>
            <div lang={native} className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[44px]">{copy.title}</h1>
              <p className="m-0 text-[15px] text-fg-muted">{copy.hint}</p>
            </div>
            <div className="flex flex-col gap-3">
              {courses.map((c, i) => (
                <LanguageCard
                  key={c.to}
                  code={c.to}
                  label={languageName(c.to, native)}
                  sub={LANGUAGES[c.to].native}
                  selected={learn === c.to}
                  disabled={!c.available}
                  badge={c.available ? undefined : copy.soon}
                  onClick={() => setLearn(c.to)}
                  delay={80 + i * 60}
                />
              ))}
            </div>
            {!ready.length && (
              <p lang={native} className="glass-subtle m-0 rounded-[20px] p-5 text-[15px] leading-relaxed text-fg-soft">
                {copy.none}
              </p>
            )}
          </>
        )}
      </main>

      {native && (step === 1 || (step === 2 && ready.length > 0)) && (
        <footer className="fixed inset-x-0 bottom-0 z-40 animate-rise px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]">
          <div lang={native} className="liquid mx-auto flex max-w-[520px] items-center gap-3 rounded-full p-2 pl-5">
            <span className="flex min-w-0 flex-1 items-center gap-2 truncate text-sm font-bold text-fg-soft">
              {country && (
                <span aria-hidden="true" className="text-[22px] leading-none">
                  {flag(country)}
                </span>
              )}
              <span className="truncate">
                {step === 1
                  ? country
                    ? countries[native].find((c) => c.code === country)?.name
                    : copy.pickCountry
                  : learn
                    ? `${languageName(native, native)} → ${languageName(learn, native)}`
                    : copy.pick}
              </span>
            </span>
            {step === 1 ? (
              <button
                type="button"
                disabled={!country}
                onClick={() => go(2)}
                className="glow-accent inline-flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-extrabold text-white transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:shadow-none"
              >
                {copy.next} <Arrow />
              </button>
            ) : (
              <button
                type="button"
                disabled={!learn || pending}
                onClick={() => startTransition(() => startLearning(native, country, learn))}
                className="glow-accent inline-flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-extrabold text-white transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:shadow-none"
              >
                {copy.start} <Arrow />
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
