"use server";

import { redirect } from "next/navigation";
import { signInWithPassword } from "@/lib/sign-in";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// `attempt` changes on every failure so the form can replay its shake animation.
export type SignInState = { error: string; email: string; attempt: number } | undefined;

export async function signIn(prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const attempt = (prev?.attempt ?? 0) + 1;
  const error = await signInWithPassword(email, password);
  if (error) return { error, email, attempt };
  redirect("/");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
