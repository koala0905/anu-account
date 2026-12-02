import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { refreshTokenGrant } from "openid-client";

import { getOidcConfiguration } from "@/lib/oidc";

export const SESSION_COOKIE = "session";

export interface Session {
  sub: string;
  name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_at: number;
  last_active_at: number;
  [key: string]: unknown;
}

const SESSION_IDLE_MAX_AGE_SECONDS = Number(
  process.env.SESSION_IDLE_MAX_AGE_SECONDS ?? 3600,
);

const REFRESH_THRESHOLD_SECONDS = 60;

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export const sessionCookieOptions = {
  ...SESSION_COOKIE_OPTIONS,
  maxAge: idleMaxAgeSeconds(),
};

function idleMaxAgeSeconds() {
  return Number.isFinite(SESSION_IDLE_MAX_AGE_SECONDS) &&
    SESSION_IDLE_MAX_AGE_SECONDS > 0
    ? SESSION_IDLE_MAX_AGE_SECONDS
    : 3600;
}

function nowInSeconds() {
  return Math.floor(Date.now() / 1000);
}

function getSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error("SESSION_SECRET is not configured");
  }
  return new TextEncoder().encode(value);
}

export async function createSessionToken(session: Session) {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${idleMaxAgeSeconds()}s`)
    .sign(getSecret());
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.last_active_at === "number" &&
      nowInSeconds() - payload.last_active_at > idleMaxAgeSeconds()
    ) {
      return null;
    }

    const session = payload as Session;

    if (!session.sub || !session.access_token) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function requiresTokenRefresh(session: Session) {
  return session.expires_at - nowInSeconds() <= REFRESH_THRESHOLD_SECONDS;
}

export async function setSessionCookie(session: Session) {
  const cookieStore = await cookies();
  const token = await createSessionToken(session);
  cookieStore.set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: idleMaxAgeSeconds(),
  });
}

export async function refreshSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const previous = await getSession();
  //console.log("Refreshed session[previous]:", previous); // Debugging line

  if (!previous) {
    return null;
  }

  if (!requiresTokenRefresh(previous)) {
    return previous;
  }

  if (!previous.refresh_token) {
    cookieStore.delete(SESSION_COOKIE);
    return null;
  }

  try {
    const config = await getOidcConfiguration();
    const tokens = await refreshTokenGrant(config, previous.refresh_token);

    const now = nowInSeconds();

    const next: Session = {
      ...previous,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? previous.refresh_token,
      id_token: tokens.id_token ?? previous.id_token,
      expires_at: now + (tokens.expires_in ?? REFRESH_THRESHOLD_SECONDS),
      last_active_at: now,
    };
    //console.log("Refreshed session:", next); // Debugging line
    await setSessionCookie(next);

    return next;
  } catch (error) {
    console.error("Session refresh failed:", error);
    cookieStore.delete(SESSION_COOKIE);
    return null;
  }
}
