"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as changes from "@/data/profile-changes";
import { getCurrentUser } from "@/lib/auth";

// The welcome flow and Settings. What each change does is in src/data/profile-changes.ts;
// here, the page follows it.

export async function startLearning(native: unknown, country: unknown, learn: unknown) {
  const user = await getCurrentUser();
  if (await changes.startLearning(user.id, native, country, learn)) redirect("/");
}

export async function setNativeLanguage(code: unknown) {
  const user = await getCurrentUser();
  const result = await changes.setNativeLanguage(user.id, code);
  if (!result) return;
  if (result === "pick") redirect("/welcome");
  refresh();
}

export async function setCountry(code: unknown) {
  const user = await getCurrentUser();
  if (await changes.setCountry(user.id, code)) refresh();
}

export async function addLanguage(code: unknown) {
  const user = await getCurrentUser();
  if (await changes.addLanguage(user.id, code)) refresh();
}

export async function switchLanguage(code: unknown) {
  const user = await getCurrentUser();
  if (await changes.switchLanguage(user.id, code)) refresh();
}

export async function uploadAvatar(form: FormData): Promise<{ error: string } | undefined> {
  const user = await getCurrentUser();
  const failed = await changes.uploadAvatar(user.id, form.get("photo"));
  if (failed) return failed;
  refresh();
}

export async function removeAvatar() {
  const user = await getCurrentUser();
  await changes.removeAvatar(user.id);
  refresh();
}
