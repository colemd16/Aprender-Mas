import { z } from "zod";
import { activeCourse, getProfile } from "@/data/profile";
import { addLanguage, setCountry, setNativeLanguage, startLearning, switchLanguage } from "@/data/profile-changes";
import { COUNTRY_CODES, SPOKEN_IN } from "@/domain/countries";
import { COURSES } from "@/domain/languages";
import { ApiError, api, readBody } from "@/lib/api";

// Who's signed in, how they're set up, and what they could set up instead.
export const GET = api(async ({ user }) => {
  const { nativeLanguage, languages, activeLanguage, country, avatarUrl } = await getProfile(user.id);
  return {
    email: user.email,
    nativeLanguage,
    languages,
    activeLanguage,
    country,
    avatarUrl,
    course: activeCourse({ nativeLanguage, languages, activeLanguage, country, avatarUrl }),
    courses: COURSES,
    countries: COUNTRY_CODES,
    suggestedCountries: SPOKEN_IN,
  };
});

const Change = z.discriminatedUnion("change", [
  z.object({ change: z.literal("start"), native: z.string(), country: z.string().nullish(), learn: z.string() }),
  z.object({ change: z.literal("native"), code: z.string() }),
  z.object({ change: z.literal("country"), code: z.string() }),
  z.object({ change: z.literal("add"), code: z.string() }),
  z.object({ change: z.literal("switch"), code: z.string() }),
]);

// One change at a time, the same ones the web's welcome flow and Settings make.
export const PATCH = api(async ({ user, request }) => {
  const c = await readBody(request, Change);
  const done =
    c.change === "start"
      ? await startLearning(user.id, c.native, c.country, c.learn)
      : c.change === "native"
        ? await setNativeLanguage(user.id, c.code)
        : c.change === "country"
          ? await setCountry(user.id, c.code)
          : c.change === "add"
            ? await addLanguage(user.id, c.code)
            : await switchLanguage(user.id, c.code);
  if (!done) throw new ApiError(400, "That isn't available.");
  return { ok: true };
});
