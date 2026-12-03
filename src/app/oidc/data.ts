import { cookies } from "next/headers";
import { decodeJwt } from "jose";

import {
  SESSION_COOKIE,
  getSession,
  requiresTokenRefresh,
  type Session,
} from "@/lib/session";

export interface OidcViewData {
  session: Session;
  rawSessionJwt?: string;
  idTokenClaims: Record<string, unknown> | null;
  sessionClaims: Record<string, unknown> | null;
  accessRemaining: number;
  idleElapsed: number;
  needsRefresh: boolean;
}

function safeDecode(token: string): Record<string, unknown> | null {
  try {
    return decodeJwt(token) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function getOidcViewData(): Promise<OidcViewData | null> {
  const session = await getSession();

  if (!session) {
    return null;
  }

  const cookieStore = await cookies();
  const rawSessionJwt = cookieStore.get(SESSION_COOKIE)?.value;

  const now = Math.floor(Date.now() / 1000);

  return {
    session,
    rawSessionJwt,
    idTokenClaims: session.id_token ? safeDecode(session.id_token) : null,
    sessionClaims: rawSessionJwt ? safeDecode(rawSessionJwt) : null,
    accessRemaining: Math.max(0, session.expires_at - now),
    idleElapsed: Math.max(0, now - session.last_active_at),
    needsRefresh: requiresTokenRefresh(session),
  };
}