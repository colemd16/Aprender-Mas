"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { addLanguage, removeAvatar, setCountry, setNativeLanguage, switchLanguage, uploadAvatar } from "@/app/[lang]/settings/actions";
import { CountryList } from "@/components/onboarding/country-list";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/components/ui/cn";
import { Sheet } from "@/components/ui/sheet";
import { flag, SPOKEN_IN, type Country, type CountryCode } from "@/domain/countries";
import { coursesFor, LANGUAGE_CODES, LANGUAGES, languageName, type LanguageCode } from "@/domain/languages";
import { useLocale, useT } from "@/i18n/client";

const smallButton =
  "inline-flex h-9 flex-none cursor-pointer items-center rounded-full px-4 text-[13px] font-bold transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:cursor-default disabled:opacity-50";

// A language's greeting in a small colored tile.
function Tile({ code, on }: { code: LanguageCode; on: boolean }) {
  return (
    <span
      aria-hidden="true"
      lang={code}
      className={cn(
        "grid size-11 flex-none place-items-center rounded-[14px] text-[13px] font-extrabold tracking-[-0.02em] transition-colors duration-300",
        on ? "bg-accent text-white shadow-[0_8px_18px_-8px_rgb(51_70_255/0.6)]" : "bg-accent/10 text-accent-strong",
      )}
    >
      {LANGUAGES[code].hello}
    </span>
  );
}

// The languages being learned (one of them practiced now), and the ones that can be added.
export function LanguagesPanel({ native, languages, active }: { native: LanguageCode; languages: LanguageCode[]; active: LanguageCode | null }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(active);
  const t = useT();
  const locale = useLocale();
  const more = coursesFor(native).filter((c) => !languages.includes(c.to));

  const act = (code: LanguageCode, action: (code: LanguageCode) => Promise<void>) =>
    startTransition(async () => {
      setShown(code);
      await action(code);
    });

  return (
    <div className="flex flex-col gap-2">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {languages.map((code) => {
          const on = shown === code;
          return (
            <li key={code} className="glass-subtle flex items-center gap-3.5 rounded-[22px] px-3.5 py-3">
              <Tile code={code} on={on} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[17px] font-bold tracking-[-0.01em]">{languageName(code, locale)}</span>
                <span lang={code} className="text-[13px] text-fg-muted">
                  {LANGUAGES[code].native}
                </span>
              </span>
              {on ? (
                <span className="flex-none rounded-full bg-ok/12 px-3 py-1.5 text-xs font-bold text-ok">{t.settings.practicing}</span>
              ) : (
                <button type="button" disabled={pending} onClick={() => act(code, switchLanguage)} className={cn(smallButton, "border border-white bg-white text-fg")}>
                  {t.settings.switch}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {more.length > 0 && (
        <>
          <h3 className="m-0 mt-3 text-[13px] font-bold tracking-[0.06em] text-fg-muted uppercase">{t.settings.addLanguage}</h3>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {more.map((c) => (
              <li key={c.to} className={cn("flex items-center gap-3.5 rounded-[22px] border border-dashed border-ink/15 px-3.5 py-3", !c.available && "opacity-70")}>
                <Tile code={c.to} on={false} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[17px] font-bold tracking-[-0.01em]">{languageName(c.to, locale)}</span>
                  <span className="text-[13px] text-fg-muted">{t.settings.taughtIn(languageName(native, locale))}</span>
                </span>
                {c.available ? (
                  <button type="button" disabled={pending} onClick={() => act(c.to, addLanguage)} className={cn(smallButton, "glow-accent bg-accent text-white")}>
                    {t.settings.add}
                  </button>
                ) : (
                  <span className="flex-none rounded-full bg-ink/6 px-3 py-1.5 text-xs font-bold text-fg-muted">{t.settings.comingSoon}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none text-fg-subtle">
    <path d="m9 6 6 6-6 6" />
  </svg>
);

const rowClass =
  "glass-subtle flex w-full cursor-pointer items-center gap-3.5 rounded-[22px] px-3.5 py-3 text-left text-fg transition-transform duration-200 ease-spring active:scale-[0.98]";

// Where they're from (as its flag) and the language they speak, both changeable.
export function AboutPanel({
  native,
  country,
  avatarUrl,
  languages,
  countries,
}: {
  native: LanguageCode;
  country: CountryCode | null;
  avatarUrl: string | null;
  languages: LanguageCode[];
  countries: Country[];
}) {
  const [pending, startTransition] = useTransition();
  const [shownCountry, setShownCountry] = useOptimistic(country);
  const [shownNative, setShownNative] = useOptimistic(native);
  const [picking, setPicking] = useState<"country" | "language" | null>(null);
  const t = useT();
  const locale = useLocale();
  // A language they're learning, picked as the one they speak: confirm first.
  const [confirming, setConfirming] = useState<LanguageCode | null>(null);
  const name = shownCountry ? countries.find((c) => c.code === shownCountry)?.name : null;

  const changeNative = (code: LanguageCode) => {
    setConfirming(null);
    setPicking(null);
    startTransition(async () => {
      setShownNative(code);
      await setNativeLanguage(code);
    });
  };
  const remaining = (code: LanguageCode) => languages.filter((l) => l !== code);

  return (
    <div className="flex flex-col gap-2">
      <PhotoEditor url={avatarUrl} country={shownCountry} />

      <button type="button" onClick={() => setPicking("country")} className={rowClass}>
        <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-[14px] bg-white text-[28px] leading-none shadow-[0_4px_12px_-6px_rgb(20_24_60/0.3)]">
          {shownCountry ? flag(shownCountry) : "🌎"}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[13px] font-bold text-fg-muted">{t.settings.from}</span>
          <span className="truncate text-[17px] font-bold tracking-[-0.01em]">{name ?? t.settings.addCountry}</span>
        </span>
        <Chevron />
      </button>

      <button type="button" aria-expanded={picking === "language"} onClick={() => setPicking(picking === "language" ? null : "language")} className={rowClass}>
        <Tile code={shownNative} on={false} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[13px] font-bold text-fg-muted">{t.settings.iSpeak}</span>
          <span className="text-[17px] font-bold tracking-[-0.01em]">{languageName(shownNative, locale)}</span>
        </span>
        <span className={cn("transition-transform duration-300 ease-spring", picking === "language" && "rotate-90")}>
          <Chevron />
        </span>
      </button>

      {picking === "language" && (
        <div className="flex animate-rise flex-col gap-2 pl-4">
          {LANGUAGE_CODES.map((code) => {
            const on = shownNative === code;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={pending}
                onClick={() => (on ? setPicking(null) : languages.includes(code) ? setConfirming(code) : changeNative(code))}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[18px] px-3.5 py-2.5 text-left transition-[transform,background] duration-200 ease-spring active:scale-[0.98]",
                  on ? "bg-white shadow-[0_0_0_2px_var(--color-accent)]" : "glass-subtle",
                )}
              >
                <span lang={code} className="flex-1 text-[15px] font-bold">
                  {LANGUAGES[code].native}
                  {LANGUAGES[code].native !== languageName(code, locale) && <span className="font-medium text-fg-muted"> · {languageName(code, locale)}</span>}
                </span>
                {on && <span className="text-xs font-bold text-accent">{t.settings.current}</span>}
              </button>
            );
          })}
        </div>
      )}

      {confirming && (
        <div role="alertdialog" aria-label={t.settings.changeSpokenLabel} className="flex animate-rise flex-col gap-3 rounded-[22px] border border-tangerine/30 bg-tangerine/10 p-4">
          <p className="m-0 text-[15px] leading-relaxed text-fg-soft">
            {t.settings.changeSpokenBody(languageName(confirming, locale))}
            {!remaining(confirming).length && t.settings.pickNext}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => changeNative(confirming)} className="h-10 cursor-pointer rounded-full bg-fg px-4 text-sm font-bold text-white transition-transform duration-200 ease-spring active:scale-95">
              {t.settings.confirmSpeak(languageName(confirming, locale))}
            </button>
            <button type="button" onClick={() => setConfirming(null)} className="h-10 cursor-pointer rounded-full border border-white bg-white/80 px-4 text-sm font-bold text-fg-soft transition-transform duration-200 ease-spring active:scale-95">
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      <Sheet open={picking === "country"} onClose={() => setPicking(null)} title={t.settings.whereFrom}>
        <CountryList
          countries={countries}
          suggested={SPOKEN_IN[shownNative]}
          selected={shownCountry}
          onPick={(code) => {
            setPicking(null);
            startTransition(async () => {
              setShownCountry(code);
              await setCountry(code);
            });
          }}
          copy={t.countries}
        />
      </Sheet>
    </div>
  );
}

// A square crop from the middle of the photo, 512×512, as a JPEG. Drawing it fresh also
// leaves the original's metadata (like where it was taken) behind.
async function squareJpeg(file: File, side = 512): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const crop = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - crop) / 2, (img.naturalHeight - crop) / 2, crop, crop, 0, 0, side, side);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no blob"))), "image/jpeg", 0.86));
  } finally {
    URL.revokeObjectURL(src);
  }
}

// Their profile photo: add, change or remove it. The new one shows at once, from the
// device, while it uploads.
function PhotoEditor({ url, country }: { url: string | null; country: CountryCode | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(url);
  const t = useT();
  const [error, setError] = useState<string | null>(null);

  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    startTransition(async () => {
      let blob: Blob;
      try {
        blob = await squareJpeg(file);
      } catch {
        setError(t.settings.photoUnreadable);
        return;
      }
      setShown(URL.createObjectURL(blob));
      const form = new FormData();
      form.append("photo", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      const result = await uploadAvatar(form);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="glass-subtle flex items-center gap-4 rounded-[26px] p-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={shown ? t.settings.changePhoto : t.settings.addPhoto}
        className="relative cursor-pointer rounded-full transition-transform duration-300 ease-spring active:scale-95"
      >
        <Avatar url={shown} country={country} size={76} />
        {pending && (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center rounded-full bg-ink/35">
            <span className="size-6 animate-spin rounded-full border-[3px] border-white/40 border-t-white" />
          </span>
        )}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="text-[13px] font-bold text-fg-muted">{t.settings.photo}</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="h-9 cursor-pointer rounded-full bg-fg px-4 text-[13px] font-bold text-white transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:opacity-50"
          >
            {shown ? t.settings.changePhoto : t.settings.addPhoto}
          </button>
          {shown && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setShown(null);
                  await removeAvatar();
                })
              }
              className="h-9 cursor-pointer rounded-full border border-white bg-white/80 px-4 text-[13px] font-bold text-fg-soft transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:opacity-50"
            >
              {t.settings.removePhoto}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="m-0 text-[13px] font-semibold text-bad">
            {error}
          </p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
