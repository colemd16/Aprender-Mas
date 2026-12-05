import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { isCountry, type CountryCode } from "@/domain/countries";
import { isLanguage, type LanguageCode } from "@/domain/languages";

export type Profile = {
  nativeLanguage: LanguageCode | null;
  languages: LanguageCode[];
  activeLanguage: LanguageCode | null;
  country: CountryCode | null;
  avatarUrl: string | null;
};

// Cached per request: the home screen reads it in two places.
export const getProfile = cache(async (userId: string): Promise<Profile> => {
  const [p] = await db
    .select({ nativeLanguage: profiles.nativeLanguage, languages: profiles.languages, activeLanguage: profiles.activeLanguage, country: profiles.country, avatarUrl: profiles.avatarUrl })
    .from(profiles)
    .where(eq(profiles.id, userId));
  return {
    nativeLanguage: isLanguage(p?.nativeLanguage) ? p.nativeLanguage : null,
    languages: (p?.languages ?? []).filter(isLanguage),
    activeLanguage: isLanguage(p?.activeLanguage) ? p.activeLanguage : null,
    country: isCountry(p?.country) ? p.country : null,
    avatarUrl: p?.avatarUrl ?? null,
  };
});

// Someone is set up once they've said what they speak and picked something to learn.
export const isOnboarded = (p: Profile) => p.nativeLanguage !== null && p.activeLanguage !== null;

export async function updateProfile(userId: string, patch: Partial<Profile>) {
  await db.update(profiles).set(patch).where(eq(profiles.id, userId));
}
