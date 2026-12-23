import { z } from "zod";
import { ApiError, readBody } from "@/lib/api";
import { signInWithPassword } from "@/lib/sign-in";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Signing in and out. The session is the same cookies the web app uses.

const Credentials = z.object({ email: z.string().max(320), password: z.string().max(1000) });

export async function POST(request: Request) {
  try {
    const { email, password } = await readBody(request, Credentials);
    const error = await signInWithPassword(email.trim(), password);
    return error ? Response.json({ error }, { status: 422 }) : Response.json({ ok: true });
  } catch (err) {
    if (err instanceof ApiError) return Response.json({ error: err.message }, { status: err.status });
    throw err;
  }
}

// Signs out this device only.
export async function DELETE() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  return Response.json({ ok: true });
}
