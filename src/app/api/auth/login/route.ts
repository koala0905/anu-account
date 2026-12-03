import { NextResponse } from "next/server";
import { createAuthorizationRequest } from "@/lib/oidc";

export async function GET() {
  const { url, codeVerifier, state } = await createAuthorizationRequest();
  console.log("codeVerifier:", codeVerifier);

  const response = NextResponse.redirect(url);

  response.cookies.set("oidc_code_verifier", codeVerifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 600,
  });

  response.cookies.set("oidc_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 600,
  });

  return response;
}
