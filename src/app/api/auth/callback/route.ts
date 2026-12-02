import { NextRequest, NextResponse } from "next/server";
import { authorizationCodeGrant, fetchUserInfo } from "openid-client";

import { getOidcConfiguration } from "@/lib/oidc";
import {
  createSessionToken,
  sessionCookieOptions,
  type Session,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const currentUrl = new URL(request.url);

  const configuredAppUrl = process.env.APP_URL;
  if (!configuredAppUrl) {
    throw new Error("APP_URL is not configured");
  }
  const appUrl = new URL(configuredAppUrl);

  const configuredRedirectUri = process.env.OIDC_REDIRECT_URI;
  if (!configuredRedirectUri) {
    throw new Error("OIDC_REDIRECT_URI is not configured");
  }
  const callbackUrl = new URL(configuredRedirectUri);

  const state = request.cookies.get("oidc_state")?.value;
  const codeVerifier = request.cookies.get("oidc_code_verifier")?.value;

  if (!state || !codeVerifier) {
    return new NextResponse("Invalid OIDC session", {
      status: 400,
    });
  }

  const returnedState = currentUrl.searchParams.get("state");

  if (!returnedState || returnedState !== state) {
    return new NextResponse("Invalid state", {
      status: 400,
    });
  }

  try {
    const config = await getOidcConfiguration();

    for (const [key, value] of currentUrl.searchParams.entries()) {
      callbackUrl.searchParams.set(key, value);
    }

    const tokens = await authorizationCodeGrant(config, callbackUrl, {
      pkceCodeVerifier: codeVerifier,
      expectedState: state,
    });

    const claims = tokens.claims();
    if (!claims?.sub) {
      throw new Error("ID token is missing the sub claim");
    }

    let userinfo: Record<string, unknown> = {};
    try {
      userinfo = await fetchUserInfo(config, tokens.access_token, claims.sub);
    } catch (error) {
      console.error("Failed to fetch UserInfo:", error);
    }
    const userinfoName =
      userinfo.display_name ??
      [userinfo.given_name, userinfo.family_name].filter(Boolean).join(" ");

    const session: Session = {
      sub: claims.sub,
      name:
        typeof userinfoName === "string" && userinfoName.length > 0
          ? userinfoName
          : typeof claims.name === "string"
            ? claims.name
            : undefined,
      email:
        typeof userinfo.email === "string" && userinfo.email.length > 0
          ? userinfo.email
          : typeof claims.email === "string"
            ? claims.email
            : undefined,
      email_verified:
        typeof userinfo.email_verified === "boolean"
          ? userinfo.email_verified
          : typeof claims.email_verified === "boolean"
            ? claims.email_verified
            : undefined,
      picture:
        typeof userinfo.picture === "string" && userinfo.picture.length > 0
          ? userinfo.picture
          : typeof claims.picture === "string" && claims.picture.length > 0
            ? claims.picture
            : undefined,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      id_token: tokens.id_token,
      expires_at: Math.floor(Date.now() / 1000) + (tokens.expires_in ?? 300),
      last_active_at: Math.floor(Date.now() / 1000),
    };

    const sessionToken = await createSessionToken(session);

    const response = NextResponse.redirect(new URL("/profile", appUrl));

    response.cookies.delete("oidc_state");
    response.cookies.delete("oidc_code_verifier");
    response.cookies.set("session", sessionToken, sessionCookieOptions);

    return response;
  } catch (error) {
    console.error("OIDC callback failed:", error);

    return new NextResponse("OIDC authentication failed", {
      status: 500,
    });
  }
}
