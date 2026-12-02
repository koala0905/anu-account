import { NextResponse } from "next/server";
import { buildEndSessionUrl, tokenRevocation } from "openid-client";

import { getOidcConfiguration } from "@/lib/oidc";
import { SESSION_COOKIE, getSession } from "@/lib/session";

export async function GET() {
  const configuredAppUrl = process.env.APP_URL;
  if (!configuredAppUrl) {
    throw new Error("APP_URL is not configured");
  }
  const appUrl = new URL(configuredAppUrl);

  const session = await getSession();
  let target = new URL("/", appUrl);

  if (session) {
    try {
      const config = await getOidcConfiguration();

      if (session.refresh_token) {
        await tokenRevocation(config, session.refresh_token).catch((error) => {
          console.error("Refresh token revocation failed:", error);
        });
      }

      if (session.access_token) {
        await tokenRevocation(config, session.access_token).catch((error) => {
          console.error("Access token revocation failed:", error);
        });
      }

      const endSessionUrl = buildEndSessionUrl(config, {
        post_logout_redirect_uri: appUrl.origin,
        ...(session.id_token ? { id_token_hint: session.id_token } : {}),
      });

      target = endSessionUrl;
    } catch (error) {
      console.error("OIDC logout failed:", error);
    }
  }

  const response = NextResponse.redirect(target);

  response.cookies.delete(SESSION_COOKIE);

  return response;
}