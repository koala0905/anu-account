"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

import { pool, query } from "@/lib/db";
import { getSession } from "@/lib/session";

export interface PasswordFormState {
  ok: boolean;
  message?: string;
  errors?: {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  };
}

const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_ROUNDS = 10;

function hashPassword(password: string) {
  const salt = bcrypt.genSaltSync(BCRYPT_ROUNDS).replace("$2b$", "$2a$");
  return bcrypt.hashSync(password, salt);
}

export async function changePasswordAction(
  _prevState: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const errors: PasswordFormState["errors"] = {};

  if (!currentPassword) {
    errors.currentPassword = "Current password is required.";
  }

  if (!newPassword) {
    errors.newPassword = "New password is required.";
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (newPassword === currentPassword) {
    errors.newPassword = "New password must be different from your current password.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (newPassword && newPassword !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, message: "Please fix the highlighted fields." };
  }

  try {
    const rows = await query(
      `SELECT password_hash
       FROM public.users
       WHERE id = $1 AND deleted_at IS NULL;`,
      [session.sub],
    );

    const passwordHash = rows[0]?.password_hash;

    if (!rows[0] || typeof passwordHash !== "string" || passwordHash.length === 0) {
      return { ok: false, message: "This account does not have a password set." };
    }

    const matches = await bcrypt.compare(currentPassword, passwordHash);

    if (!matches) {
      return {
        ok: false,
        errors: { currentPassword: "Current password is incorrect." },
        message: "Current password is incorrect.",
      };
    }

    const newHash = hashPassword(newPassword);

    const result = await pool.query(
      `UPDATE public.users
       SET password_hash = $1, updated_at = NOW()
       WHERE id = $2 AND deleted_at IS NULL;`,
      [newHash, session.sub],
    );

    if (result.rowCount === 0) {
      return { ok: false, message: "Account not found." };
    }

    return { ok: true, message: "Password updated successfully." };
  } catch (error) {
    console.error("Failed to update password:", error);

    return { ok: false, message: "Failed to update password. Please try again." };
  }
}
