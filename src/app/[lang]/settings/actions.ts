"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile, updateProfile } from "@/data/profile";
import { isCountry } from "@/domain/countries";
import { courseReady, isLanguage } from "@/domain/languages";
import { getActionT, rememberLocale } from "@/i18n/action";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// First visit: the language they speak, where they're from, and what they'll learn.
export async function startLearning(native: unknown, country: unknown, learn: unknown) {
  const user = await getCurrentUser();
  if (!isLanguage(native) || !isLanguage(learn) || !courseReady(native, learn)) return;
  const profile = await getProfile(user.id);
  await updateProfile(user.id, {
    nativeLanguage: native,
    country: isCountry(country) ? country : profile.country,
    languages: [...new Set([...profile.languages, learn])],
    activeLanguage: learn,
  });
  await rememberLocale(native);
  redirect("/");
}

// Settings: the language they speak. One they were learning comes off their list (its
// progress stays saved); if that was the only one, they pick what to learn next.
export async function setNativeLanguage(code: unknown) {
  const user = await getCurrentUser();
  if (!isLanguage(code)) return;
  const profile = await getProfile(user.id);
  const languages = profile.languages.filter((l) => l !== code);
  const activeLanguage = profile.activeLanguage && languages.includes(profile.activeLanguage) ? profile.activeLanguage : (languages[0] ?? null);
  await updateProfile(user.id, { nativeLanguage: code, languages, activeLanguage });
  await rememberLocale(code);
  if (!activeLanguage) redirect("/welcome");
  refresh();
}

export async function setCountry(code: unknown) {
  const user = await getCurrentUser();
  if (!isCountry(code)) return;
  await updateProfile(user.id, { country: code });
  refresh();
}

// Settings: start another language (it becomes the one practiced).
export async function addLanguage(code: unknown) {
  const user = await getCurrentUser();
  const profile = await getProfile(user.id);
  if (!profile.nativeLanguage || !isLanguage(code) || !courseReady(profile.nativeLanguage, code)) return;
  await updateProfile(user.id, { languages: [...new Set([...profile.languages, code])], activeLanguage: code });
  refresh();
}

// Settings: practice a language already started.
export async function switchLanguage(code: unknown) {
  const user = await getCurrentUser();
  const profile = await getProfile(user.id);
  if (!isLanguage(code) || !profile.languages.includes(code)) return;
  await updateProfile(user.id, { activeLanguage: code });
  refresh();
}

const AVATARS = "avatars";
const MAX_AVATAR_BYTES = 1024 * 1024;

// A new profile photo: the page sends a 512×512 JPEG it has already cropped (which also
// leaves behind the photo's metadata, like where it was taken). Stored as
// avatars/<user id>/<time>.jpg, a fresh name each time so no one sees a cached old one;
// the previous file is deleted. Uploads go through the user's own Supabase session, so
// the storage rules (drizzle/0011_avatars_bucket.sql) hold too.
export async function uploadAvatar(form: FormData): Promise<{ error: string } | undefined> {
  const user = await getCurrentUser();
  const file = form.get("photo");
  if (!(file instanceof File) || file.type !== "image/jpeg" || !file.size) return { error: (await getActionT()).settings.photoUnreadable };
  if (file.size > MAX_AVATAR_BYTES) return { error: (await getActionT()).settings.photoTooBig };

  const supabase = await createSupabaseServerClient();
  const bucket = supabase.storage.from(AVATARS);
  const path = `${user.id}/${Date.now()}.jpg`;
  const { error } = await bucket.upload(path, file, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) return { error: (await getActionT()).settings.photoFailed };
  await updateProfile(user.id, { avatarUrl: bucket.getPublicUrl(path).data.publicUrl });
  await removeOldAvatars(user.id, path);
  refresh();
}

export async function removeAvatar() {
  const user = await getCurrentUser();
  await updateProfile(user.id, { avatarUrl: null });
  await removeOldAvatars(user.id, null);
  refresh();
}

// Every photo in their folder but the one kept.
async function removeOldAvatars(userId: string, keep: string | null) {
  const bucket = (await createSupabaseServerClient()).storage.from(AVATARS);
  const { data } = await bucket.list(userId);
  const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (old.length) await bucket.remove(old);
}
