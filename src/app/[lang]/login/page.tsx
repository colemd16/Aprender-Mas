import type { Metadata } from "next";
import { Wordmark } from "@/components/ui/wordmark";
import { getT } from "@/i18n/server";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.signIn} · Morph` };
}

// Spanish lines that cycle above the tagline; each gets a 3-second slot in a 12s loop.
// Sentences from the languages Morph teaches, one at a time.
const PHRASES = [
  { text: "Estábamos.", lang: "es", accent: false },
  { text: "I would have known.", lang: "en", accent: true },
  { text: "Si hubiera sabido…", lang: "es", accent: false },
  { text: "She's been there.", lang: "en", accent: true },
];

export default async function LoginPage() {
  const t = await getT();
  return (
    <div className="flex min-h-app flex-col">
      <header className="px-5 py-4 sm:px-8 sm:py-6">
        <Wordmark />
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-wrap content-center items-center justify-center gap-x-24 gap-y-9 px-4 pt-2 pb-8 sm:gap-y-14 sm:p-8">
        <div className="flex flex-[1_1_380px] animate-rise flex-col gap-4 px-1 sm:gap-7 sm:px-0">
          <div aria-hidden="true" className="grid text-[clamp(40px,6vw,64px)] leading-[1.1] font-extrabold tracking-[-0.045em]">
            {PHRASES.map((p, i) => (
              <span
                key={p.text}
                lang={p.lang}
                className={`animate-phrase-cycle [grid-area:1/1] self-end opacity-0 ${p.accent ? "text-accent-strong" : ""}`}
                style={{ animationDelay: `${i * 3}s` }}
              >
                {p.text}
              </span>
            ))}
          </div>
          <p className="m-0 max-w-[440px] text-[17px] leading-relaxed text-fg-muted sm:text-[19px]">
            {t.login.tagline}
          </p>
        </div>

        <LoginForm />
      </main>
    </div>
  );
}
