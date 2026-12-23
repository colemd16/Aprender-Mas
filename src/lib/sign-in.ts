import "server-only";
import { getProfile } from "@/data/profile";
import { getActionT, rememberLocale } from "@/i18n/action";
import { createSupabaseServerClient } from "./supabase/server";

// Signs in and sets the session cookies. Returns what went wrong, or null.
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  const t = await getActionT();
  if (!email || !password) return t.login.missing;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return error.code === "invalid_credentials" ? t.login.wrong : error.message;
  // The app speaks the language this account speaks, whatever this device used before.
  const { nativeLanguage } = await getProfile(data.user.id);
  if (nativeLanguage) await rememberLocale(nativeLanguage);
  return null;
}
