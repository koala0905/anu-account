"use server";

import { fetchUserInfo, tokenIntrospection } from "openid-client";

import { getOidcConfiguration } from "@/lib/oidc";
import { getSession, refreshSession } from "@/lib/session";

export async function refreshNow(): Promise<boolean> {
  const session = await refreshSession();
  return session !== null;
}

export async function fetchUserinfo() {
  const session = await getSession();
  if (!session) {
    throw new Error("No active session");
  }

  const config = await getOidcConfiguration();
  const claims = await fetchUserInfo(config, session.access_token, session.sub);

  return JSON.parse(JSON.stringify(claims));
}

export async function introspect(kind: "access" | "refresh") {
  const session = await getSession();
  if (!session) {
    throw new Error("No active session");
  }

  const token =
    kind === "access" ? session.access_token : session.refresh_token;
  if (!token) {
    throw new Error("Token not available");
  }

  const config = await getOidcConfiguration();
  const result = await tokenIntrospection(config, token);

  return JSON.parse(JSON.stringify(result));
}