"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import QRCode from "qrcode";

import {
  beginTotpEnrollment,
  confirmTotpEnrollment,
  disableTotp,
  getMfaState,
  regenerateRecoveryCodes,
  verifyPasswordForUser,
  verifyTotpForUser,
} from "@/lib/mfa";
import { getSession } from "@/lib/session";

export interface MfaEnrollment {
  qrDataUrl: string;
  secret: string;
}

export interface MfaFormState {
  ok: boolean;
  message?: string;
  errors?: {
    code?: string;
    password?: string;
  };
  enrollment?: MfaEnrollment;
  recoveryCodes?: string[];
}

export async function beginTotpAction(): Promise<MfaFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  try {
    const state = await getMfaState(session.sub);

    if (state.enabled) {
      return { ok: false, message: "2-step verification is already enabled." };
    }

    const { secret, otpauthUri } = await beginTotpEnrollment(session.sub);
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
      width: 220,
      margin: 1,
    });

    return { ok: true, enrollment: { qrDataUrl, secret } };
  } catch (error) {
    console.error("Failed to start 2FA enrollment:", error);

    return {
      ok: false,
      message: "Failed to start setup. Please try again.",
    };
  }
}

export async function confirmTotpAction(
  _prevState: MfaFormState,
  formData: FormData,
): Promise<MfaFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  const code = String(formData.get("code") ?? "").trim();

  if (!code) {
    return { ok: false, errors: { code: "Enter the 6-digit code." } };
  }

  try {
    const result = await confirmTotpEnrollment(session.sub, code);

    if (!result.ok) {
      return {
        ok: false,
        errors: { code: "That code is not valid. Please try again." },
      };
    }

    revalidatePath("/security/2fa");

    return {
      ok: true,
      message: "2-step verification is now enabled.",
      recoveryCodes: result.recoveryCodes,
    };
  } catch (error) {
    console.error("Failed to confirm 2FA enrollment:", error);

    return { ok: false, message: "Failed to verify the code. Please try again." };
  }
}

export async function regenerateRecoveryCodesAction(
  _prevState: MfaFormState,
  formData: FormData,
): Promise<MfaFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  const code = String(formData.get("code") ?? "").trim();

  if (!code) {
    return { ok: false, errors: { code: "Enter a code from your authenticator app." } };
  }

  try {
    const valid = await verifyTotpForUser(session.sub, code);

    if (!valid) {
      return {
        ok: false,
        errors: { code: "That code is not valid. Please try again." },
      };
    }

    const recoveryCodes = await regenerateRecoveryCodes(session.sub);

    revalidatePath("/security/2fa");

    return {
      ok: true,
      message: "New recovery codes generated.",
      recoveryCodes,
    };
  } catch (error) {
    console.error("Failed to regenerate recovery codes:", error);

    return { ok: false, message: "Failed to generate codes. Please try again." };
  }
}

export async function disableTotpAction(
  _prevState: MfaFormState,
  formData: FormData,
): Promise<MfaFormState> {
  const session = await getSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  const code = String(formData.get("code") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!code && !password) {
    return {
      ok: false,
      errors: {
        code: "Enter a code from your authenticator app or your password.",
      },
    };
  }

  try {
    let authorized = false;

    if (code) {
      authorized = await verifyTotpForUser(session.sub, code);
    }

    if (!authorized && password) {
      authorized = await verifyPasswordForUser(session.sub, password);
    }

    if (!authorized) {
      return {
        ok: false,
        errors: { code: "Verification failed. Please try again." },
      };
    }

    await disableTotp(session.sub);

    revalidatePath("/security/2fa");

    return { ok: true, message: "2-step verification has been turned off." };
  } catch (error) {
    console.error("Failed to disable 2FA:", error);

    return { ok: false, message: "Failed to turn off. Please try again." };
  }
}
