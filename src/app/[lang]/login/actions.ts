"use server";

import { redirect } from "next/navigation";
import { getProfile } from "@/data/profile";
import { getActionT, rememberLocale } from "@/i18n/action";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// `attempt` changes on every failure so the form can replay its shake animation.
export type SignInState = { error: string; email: string; attempt: number } | undefined;

export async function signIn(prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const attempt = (prev?.attempt ?? 0) + 1;
  const t = await getActionT();
  if (!email || !password) return { error: t.login.missing, email, attempt };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message = error.code === "invalid_credentials" ? t.login.wrong : error.message;
    return { error: message, email, attempt };
  }
  // The app speaks the language this account speaks, whatever this device used before.
  const { nativeLanguage } = await getProfile(data.user.id);
  if (nativeLanguage) await rememberLocale(nativeLanguage);
  redirect("/");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
