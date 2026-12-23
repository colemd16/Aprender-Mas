import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { activeCourse, getProfile } from "@/data/profile";
import type { Course } from "@/domain/languages";
import { findCurrentUser, type CurrentUser } from "./auth";

// The JSON API the iPhone app uses (src/app/api/v1). It is a thin layer over the same data
// functions and actions the web pages call, signed in with the same session cookies.
// Errors are always { error } with a message ready to show, in the learner's language.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

type Context<P> = { params: Promise<P> };
type Handler<P> = (ctx: { user: CurrentUser; request: Request; params: P }) => Promise<unknown>;

const failure = (status: number, error: string, code?: string) => Response.json({ error, code }, { status, headers: { "Cache-Control": "no-store" } });

// Wraps a route: signed-in users only, the result sent as JSON, errors as { error }.
export function api<P = Record<string, never>>(handler: Handler<P>) {
  return async (request: Request, context: Context<P>): Promise<Response> => {
    const user = await findCurrentUser();
    if (!user) return failure(401, "Signed out.", "signed_out");
    try {
      const result = await handler({ user, request, params: await context.params });
      return Response.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      if (err instanceof ApiError) return failure(err.status, err.message, err.code);
      unstable_rethrow(err);
      console.error(`${request.method} ${new URL(request.url).pathname} failed`, err);
      return failure(500, "Something went wrong.");
    }
  };
}

// The request's JSON, checked against a schema.
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new ApiError(400, "Bad request.");
  return parsed.data;
}

// The course being practiced. Someone without one still has to pick their languages.
export async function apiCourse(userId: string): Promise<Course> {
  const course = activeCourse(await getProfile(userId));
  if (!course) throw new ApiError(409, "Pick your languages first.", "needs_setup");
  return course;
}

// Actions answer { ok: false, message } when something can't be done; here that's an error.
export function unwrap<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new ApiError(422, "message" in result && typeof result.message === "string" ? result.message : "Something went wrong.");
  return result as Extract<T, { ok: true }>;
}
