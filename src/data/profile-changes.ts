import "server-only";
import { isCountry } from "@/domain/countries";
import { courseReady, isLanguage } from "@/domain/languages";
import { getActionT, rememberLocale } from "@/i18n/action";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProfile, updateProfile } from "./profile";

// Changes to a learner's profile, shared by Settings and the welcome flow on the web
// (server actions) and in the iPhone app (/api/v1/me). `userId` must come from the session.
// Each checks its input; one that doesn't make sense changes nothing and returns false.

// First visit: the language they speak, where they're from, and what they'll learn.
export async function startLearning(userId: string, native: unknown, country: unknown, learn: unknown) {
  if (!isLanguage(native) || !isLanguage(learn) || !courseReady(native, learn)) return false;
  const profile = await getProfile(userId);
  await updateProfile(userId, {
    nativeLanguage: native,
    country: isCountry(country) ? country : profile.country,
    languages: [...new Set([...profile.languages, learn])],
    activeLanguage: learn,
  });
  await rememberLocale(native);
  return true;
}

// The language they speak. One they were learning comes off their list (its progress
// stays saved); if that was the only one, they pick what to learn next ("pick").
export async function setNativeLanguage(userId: string, code: unknown): Promise<false | "done" | "pick"> {
  if (!isLanguage(code)) return false;
  const profile = await getProfile(userId);
  const languages = profile.languages.filter((l) => l !== code);
  const activeLanguage = profile.activeLanguage && languages.includes(profile.activeLanguage) ? profile.activeLanguage : (languages[0] ?? null);
  await updateProfile(userId, { nativeLanguage: code, languages, activeLanguage });
  await rememberLocale(code);
  return activeLanguage ? "done" : "pick";
}

export async function setCountry(userId: string, code: unknown) {
  if (!isCountry(code)) return false;
  await updateProfile(userId, { country: code });
  return true;
}

// Start another language (it becomes the one practiced).
export async function addLanguage(userId: string, code: unknown) {
  const profile = await getProfile(userId);
  if (!profile.nativeLanguage || !isLanguage(code) || !courseReady(profile.nativeLanguage, code)) return false;
  await updateProfile(userId, { languages: [...new Set([...profile.languages, code])], activeLanguage: code });
  return true;
}

// Practice a language already started.
export async function switchLanguage(userId: string, code: unknown) {
  const profile = await getProfile(userId);
  if (!isLanguage(code) || !profile.languages.includes(code)) return false;
  await updateProfile(userId, { activeLanguage: code });
  return true;
}

const AVATARS = "avatars";
const MAX_AVATAR_BYTES = 1024 * 1024;

// A new profile photo: a 512×512 JPEG already cropped where it was picked (which also
// leaves behind the photo's metadata, like where it was taken). Stored as
// avatars/<user id>/<time>.jpg, a fresh name each time so no one sees a cached old one;
// the previous file is deleted. Uploads go through the user's own Supabase session, so
// the storage rules (drizzle/0011_avatars_bucket.sql) hold too.
export async function uploadAvatar(userId: string, file: unknown): Promise<{ error: string } | undefined> {
  if (!(file instanceof File) || file.type !== "image/jpeg" || !file.size) return { error: (await getActionT()).settings.photoUnreadable };
  if (file.size > MAX_AVATAR_BYTES) return { error: (await getActionT()).settings.photoTooBig };

  const supabase = await createSupabaseServerClient();
  const bucket = supabase.storage.from(AVATARS);
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await bucket.upload(path, file, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) return { error: (await getActionT()).settings.photoFailed };
  await updateProfile(userId, { avatarUrl: bucket.getPublicUrl(path).data.publicUrl });
  await removeOldAvatars(userId, path);
}

export async function removeAvatar(userId: string) {
  await updateProfile(userId, { avatarUrl: null });
  await removeOldAvatars(userId, null);
}

// Every photo in their folder but the one kept.
async function removeOldAvatars(userId: string, keep: string | null) {
  const bucket = (await createSupabaseServerClient()).storage.from(AVATARS);
  const { data } = await bucket.list(userId);
  const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (old.length) await bucket.remove(old);
}
