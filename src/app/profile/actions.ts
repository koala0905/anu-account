"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import sharp from "sharp";

import { uploadAvatar } from "@/lib/avatar";
import { pool } from "@/lib/db";
import { updateProfile, type UpdateProfileInput } from "@/lib/profile";
import { getSession, setSessionCookie } from "@/lib/session";

export interface ProfileFormState {
  ok: boolean;
  message?: string;
  errors?: Partial<Record<keyof UpdateProfileInput, string>>;
}

export interface AvatarFormState {
  ok: boolean;
  message?: string;
}

const AVATAR_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const AVATAR_MAX_SIZE = 2 * 1024 * 1024;

export async function updateAvatarAction(
  _prevState: AvatarFormState,
  formData: FormData,
): Promise<AvatarFormState> {
  const session = await getSession();

  if (!session) {
    return { ok: false, message: "You must be logged in to change your avatar." };
  }

  const file = formData.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Please choose an image file." };
  }

  if (!AVATAR_TYPES.has(file.type)) {
    return { ok: false, message: "Only PNG, JPEG, WebP and GIF images are supported." };
  }

  if (file.size > AVATAR_MAX_SIZE) {
    return { ok: false, message: "Image must be 2MB or smaller." };
  }

  try {
    const pngBuffer = await sharp(await file.arrayBuffer())
      .rotate()
      .resize({ width: 512, height: 512, fit: "cover" })
      .png()
      .toBuffer();

    const avatarUrl = await uploadAvatar(session.sub, pngBuffer, "image/png");

    const result = await pool.query(
      `UPDATE public.profiles
       SET avatar_url = $1, updated_at = NOW()
       WHERE user_id = $2;`,
      [avatarUrl, session.sub],
    );

    if (result.rowCount === 0) {
      return { ok: false, message: "Profile not found." };
    }

    await setSessionCookie({
      ...session,
      picture: avatarUrl,
    });

    revalidatePath("/profile");

    return { ok: true, message: "Avatar updated successfully." };
  } catch (error) {
    console.error("Failed to update avatar:", error);

    return { ok: false, message: "Failed to upload avatar. Please try again." };
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function updateProfileAction(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  const given_name = String(formData.get("given_name") ?? "").trim();
  const family_name = String(formData.get("family_name") ?? "").trim();
  const display_name = String(formData.get("display_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();

  const errors: ProfileFormState["errors"] = {};

  if (!given_name) {
    errors.given_name = "Given name is required.";
  }

  if (!family_name) {
    errors.family_name = "Family name is required.";
  }

  if (!display_name) {
    errors.display_name = "Display name is required.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (errors && Object.keys(errors).length > 0) {
    return { ok: false, errors, message: "Please fix the highlighted fields." };
  }

  try {
    const updated = await updateProfile(session.sub, {
      given_name,
      family_name,
      display_name,
      email,
    });

    if (!updated) {
      return { ok: false, message: "Profile not found." };
    }

    await setSessionCookie({
      ...session,
      name: display_name,
      email,
    });

    revalidatePath("/profile");

    return { ok: true, message: "Profile updated successfully." };
  } catch (error) {
    console.error("Failed to update profile:", error);

    return { ok: false, message: "Failed to update profile. Please try again." };
  }
}