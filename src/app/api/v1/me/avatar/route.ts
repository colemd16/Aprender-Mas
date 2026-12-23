import { removeAvatar, uploadAvatar } from "@/data/profile-changes";
import { ApiError, api } from "@/lib/api";

// The profile photo: a form with a 512×512 JPEG as `photo`.
export const POST = api(async ({ user, request }) => {
  const form = await request.formData().catch(() => null);
  const failed = await uploadAvatar(user.id, form?.get("photo"));
  if (failed) throw new ApiError(422, failed.error);
});

export const DELETE = api(({ user }) => removeAvatar(user.id));
