import { pool, query } from "@/lib/db";

export interface Profile {
  user_id: string;
  given_name: string;
  family_name: string;
  display_name: string;
  email: string;
  email_verified: boolean;
  avatar_url: string | null;
  settings: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateProfileInput {
  given_name: string;
  family_name: string;
  display_name: string;
  email: string;
}

export async function getProfile(sub: string): Promise<Profile | null> {
  const rows = await query(
    `
    SELECT p.*, u.email, u.email_verified
    FROM public.profiles p 
    INNER JOIN users u ON p.user_id = u.id
    WHERE p.user_id = $1;
    `,
    [sub],
  );

  if (!rows[0]) {
    return null;
  }

  const row = rows[0];

  return {
    user_id: String(row.user_id),
    given_name: String(row.given_name ?? ""),
    family_name: String(row.family_name ?? ""),
    display_name: String(row.display_name ?? ""),
    email: String(row.email ?? ""),
    email_verified: Boolean(row.email_verified ?? false),
    avatar_url:
      typeof row.avatar_url === "string" && row.avatar_url.length > 0
        ? `${row.avatar_url}?v=${new Date(row.updated_at as Date).getTime()}`
        : "http://s3.traefik.me/public/avatar/default.png",
    settings: row.settings as Record<string, unknown>,
    created_at: row.created_at as Date,
    updated_at: row.updated_at as Date,
  };
}

export async function updateProfile(
  sub: string,
  input: UpdateProfileInput,
): Promise<Profile | null> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const profilesResult = await client.query(
      `UPDATE public.profiles
       SET given_name = $1, family_name = $2, display_name = $3, updated_at = NOW()
       WHERE user_id = $4;`,
      [input.given_name, input.family_name, input.display_name, sub],
    );

    await client.query(
      `UPDATE public.users
       SET email = $1,
           email_verified = CASE
               WHEN email IS DISTINCT FROM $1 THEN false
               ELSE email_verified
           END
       WHERE id = $2;`,
      [input.email, sub],
    );

    await client.query("COMMIT");

    if (profilesResult.rowCount === 0) {
      return null;
    }
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return getProfile(sub);
}
