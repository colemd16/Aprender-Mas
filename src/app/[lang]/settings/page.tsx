import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/[lang]/login/actions";
import { AboutPanel, LanguagesPanel } from "@/components/settings/settings-panels";
import { buttonClasses } from "@/components/ui/button";
import { getProfile } from "@/data/profile";
import { countryNames } from "@/domain/countries";
import { languageName } from "@/domain/languages";
import { getLocale, getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.settings} · Morph` };
}

export default async function SettingsPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-7 px-5 pt-6 sm:px-8 sm:pt-10">
      <h1 className="m-0 animate-rise text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">{t.settings.title}</h1>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}

function Section({ title, hint, delay, children }: { title: string; hint?: string; delay: number; children: ReactNode }) {
  return (
    <section className="flex animate-rise flex-col gap-3" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex flex-col gap-0.5">
        <h2 className="m-0 text-[17px] font-extrabold tracking-[-0.02em]">{title}</h2>
        {hint && <p className="m-0 text-sm text-fg-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

async function Settings() {
  const user = await getCurrentUser();
  const profile = await getProfile(user.id);
  if (!profile.nativeLanguage) redirect("/welcome");
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  return (
    <>
      <Section title={t.settings.about} delay={60}>
        <AboutPanel native={profile.nativeLanguage} country={profile.country} avatarUrl={profile.avatarUrl} languages={profile.languages} countries={countryNames(locale)} />
      </Section>

      <Section title={t.settings.learning} hint={t.settings.learningHint(languageName(profile.nativeLanguage, locale))} delay={120}>
        <LanguagesPanel native={profile.nativeLanguage} languages={profile.languages} active={profile.activeLanguage} />
      </Section>

      <Section title={t.settings.account} delay={180}>
        <div className="glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-[22px] py-3 pr-3 pl-4">
          <span className="flex min-w-0 flex-col">
            <span className="text-[13px] font-bold text-fg-muted">{t.settings.signedInAs}</span>
            <span className="truncate text-[15px] font-semibold">{user.email ?? "—"}</span>
          </span>
          <form action={signOut}>
            <button type="submit" className={buttonClasses({ variant: "secondary", className: "h-10 px-4 text-sm" })}>
              {t.settings.signOut}
            </button>
          </form>
        </div>
      </Section>
    </>
  );
}

async function SettingsSkeleton() {
  const t = await getT();
  return (
    <div aria-busy="true" aria-label={t.settings.loading} className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[70px] animate-pulse rounded-[22px] bg-white/55" />
      ))}
    </div>
  );
}
