import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import * as OTPAuth from "otpauth";

import { pool, query } from "@/lib/db";

const TOTP_ISSUER = "ANU Account";
const TOTP_ALGORITHM = "SHA1";
const TOTP_DIGITS = 6;
const TOTP_PERIOD = 30;

const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_LENGTH = 10;
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const ENCRYPTION_VERSION = "v1";
const BCRYPT_ROUNDS = 10;

export interface MfaState {
  enabled: boolean;
  confirmedAt: Date | null;
  recoveryCodesRemaining: number;
  required: boolean;
}

export interface TotpEnrollment {
  secret: string;
  otpauthUri: string;
}

export function getEncryptionKey(): Buffer {
  const raw = process.env.MFA_ENCRYPTION_KEY;

  if (!raw) {
    throw new Error("MFA_ENCRYPTION_KEY is not configured");
  }
  // console.log("MFA_ENCRYPTION_KEY:", raw);

  const key = Buffer.from(raw, "base64");

  if (key.length !== 32) {
    throw new Error("MFA_ENCRYPTION_KEY must be 32 bytes, base64 encoded");
  }

  return key;
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    ENCRYPTION_VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

export function decryptSecret(payload: string): string {
  const [version, ivB64, tagB64, ciphertextB64] = payload.split(":");

  if (version !== ENCRYPTION_VERSION) {
    throw new Error(`Unsupported MFA secret version: ${version}`);
  }

  const key = getEncryptionKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

function createTotp(secretBase32: string, label: string) {
  return new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label,
    algorithm: TOTP_ALGORITHM,
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

function verifyTotp(secretBase32: string, token: string) {
  const candidate = token.replace(/\s+/g, "");

  if (!/^\d{6}$/.test(candidate)) {
    return false;
  }

  const delta = createTotp(secretBase32, TOTP_ISSUER).validate({
    token: candidate,
    window: 1,
  });

  return delta !== null;
}

function generateRecoveryCode() {
  const bytes = randomBytes(RECOVERY_CODE_LENGTH);
  let code = "";

  for (let i = 0; i < RECOVERY_CODE_LENGTH; i += 1) {
    code += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }

  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

function hashRecoveryCode(code: string) {
  const salt = bcrypt.genSaltSync(BCRYPT_ROUNDS).replace("$2b$", "$2a$");
  return bcrypt.hashSync(code, salt);
}

async function getUserLabel(sub: string): Promise<string> {
  const rows = await query(
    `SELECT COALESCE(NULLIF(email, ''), NULLIF(username, ''), id::text) AS label
     FROM public.users
     WHERE id = $1;`,
    [sub],
  );

  const label = rows[0]?.label;

  return typeof label === "string" && label.length > 0 ? label : sub;
}

async function getActiveTotpHash(sub: string): Promise<string | null> {
  const rows = await query(
    `SELECT secret
     FROM public.mfa
     WHERE user_id = $1
       AND type = 'totp'
       AND confirmed_at IS NOT NULL
       AND deleted_at IS NULL
     LIMIT 1;`,
    [sub],
  );

  const secret = rows[0]?.secret;

  return typeof secret === "string" ? secret : null;
}

export async function getMfaState(sub: string): Promise<MfaState> {
  const [userRows, recoveryRows] = await Promise.all([
    query(
      `SELECT mfa_enabled, mfa_required
       FROM public.users
       WHERE id = $1;`,
      [sub],
    ),
    query(
      `SELECT count(*)::int AS remaining
       FROM public.mfa
       WHERE user_id = $1
         AND type = 'recovery'
         AND deleted_at IS NULL
         AND last_used_at IS NULL;`,
      [sub],
    ),
  ]);

  const totpRows = await query(
    `SELECT confirmed_at
     FROM public.mfa
     WHERE user_id = $1
       AND type = 'totp'
       AND confirmed_at IS NOT NULL
       AND deleted_at IS NULL
     LIMIT 1;`,
    [sub],
  );

  const confirmedAt = totpRows[0]?.confirmed_at;

  return {
    enabled: Boolean(userRows[0]?.mfa_enabled) && Boolean(confirmedAt),
    confirmedAt: confirmedAt ? new Date(confirmedAt as string) : null,
    recoveryCodesRemaining: Number(recoveryRows[0]?.remaining ?? 0),
    required: Boolean(userRows[0]?.mfa_required),
  };
}

export async function beginTotpEnrollment(
  sub: string,
): Promise<TotpEnrollment> {
  const secret = new OTPAuth.Secret({ size: 20 });
  const label = await getUserLabel(sub);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE public.mfa
       SET deleted_at = now(), updated_at = now()
       WHERE user_id = $1
         AND type = 'totp'
         AND confirmed_at IS NULL
         AND deleted_at IS NULL;`,
      [sub],
    );

    await client.query(
      `INSERT INTO public.mfa (user_id, type, label, secret)
       VALUES ($1, 'totp', $2, $3);`,
      [sub, label, encryptSecret(secret.base32)],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    secret: secret.base32,
    otpauthUri: createTotp(secret.base32, label).toString(),
  };
}

export async function confirmTotpEnrollment(
  sub: string,
  token: string,
): Promise<{ ok: true; recoveryCodes: string[] } | { ok: false }> {
  const rows = await query(
    `SELECT id, secret
     FROM public.mfa
     WHERE user_id = $1
       AND type = 'totp'
       AND confirmed_at IS NULL
       AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1;`,
    [sub],
  );

  const enrollment = rows[0];

  if (!enrollment) {
    return { ok: false };
  }

  const secret = decryptSecret(String(enrollment.secret));

  if (!verifyTotp(secret, token)) {
    return { ok: false };
  }

  const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
    generateRecoveryCode(),
  );

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE public.mfa
       SET confirmed_at = now(), last_used_at = now(), updated_at = now()
       WHERE id = $1;`,
      [enrollment.id],
    );

    await client.query(
      `UPDATE public.mfa
       SET deleted_at = now(), updated_at = now()
       WHERE user_id = $1
         AND type = 'recovery'
         AND deleted_at IS NULL;`,
      [sub],
    );

    for (const code of recoveryCodes) {
      await client.query(
        `INSERT INTO public.mfa (user_id, type, secret, confirmed_at)
         VALUES ($1, 'recovery', $2, now());`,
        [sub, hashRecoveryCode(code)],
      );
    }

    await client.query(
      `UPDATE public.users
       SET mfa_enabled = true, updated_at = now()
       WHERE id = $1;`,
      [sub],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return { ok: true, recoveryCodes };
}

export async function verifyTotpForUser(
  sub: string,
  token: string,
): Promise<boolean> {
  const secretHash = await getActiveTotpHash(sub);

  if (!secretHash) {
    return false;
  }

  const secret = decryptSecret(secretHash);

  if (!verifyTotp(secret, token)) {
    return false;
  }

  await pool.query(
    `UPDATE public.mfa
     SET last_used_at = now(), updated_at = now()
     WHERE user_id = $1
       AND type = 'totp'
       AND deleted_at IS NULL;`,
    [sub],
  );

  return true;
}

export async function verifyPasswordForUser(
  sub: string,
  password: string,
): Promise<boolean> {
  const rows = await query(
    `SELECT password_hash
     FROM public.users
     WHERE id = $1 AND deleted_at IS NULL;`,
    [sub],
  );

  const passwordHash = rows[0]?.password_hash;

  if (typeof passwordHash !== "string" || passwordHash.length === 0) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}

export async function regenerateRecoveryCodes(sub: string): Promise<string[]> {
  const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
    generateRecoveryCode(),
  );

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE public.mfa
       SET deleted_at = now(), updated_at = now()
       WHERE user_id = $1
         AND type = 'recovery'
         AND deleted_at IS NULL;`,
      [sub],
    );

    for (const code of recoveryCodes) {
      await client.query(
        `INSERT INTO public.mfa (user_id, type, secret, confirmed_at)
         VALUES ($1, 'recovery', $2, now());`,
        [sub, hashRecoveryCode(code)],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return recoveryCodes;
}

export async function disableTotp(sub: string) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE public.mfa
       SET deleted_at = now(), updated_at = now()
       WHERE user_id = $1
         AND deleted_at IS NULL;`,
      [sub],
    );

    await client.query(
      `UPDATE public.users
       SET mfa_enabled = false, updated_at = now()
       WHERE id = $1;`,
      [sub],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
