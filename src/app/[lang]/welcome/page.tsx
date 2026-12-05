import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LanguagePicker } from "@/components/onboarding/language-picker";
import { getProfile, isOnboarded } from "@/data/profile";
import { countryNames } from "@/domain/countries";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.welcome} · Morph` };
}

export default function WelcomePage() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}

// A new account picks its languages here first; anyone already set up goes home.
async function Welcome() {
  const user = await getCurrentUser();
  const profile = await getProfile(user.id);
  if (isOnboarded(profile)) redirect("/");
  return (
    <LanguagePicker
      countries={{ en: countryNames("en"), es: countryNames("es") }}
      initial={{ native: profile.nativeLanguage, country: profile.country }}
    />
  );
}
