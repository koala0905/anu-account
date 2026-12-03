import {
  allowInsecureRequests,
  calculatePKCECodeChallenge,
  discovery,
  randomPKCECodeVerifier,
  randomState,
  type Configuration,
} from "openid-client";

const issuer = new URL(process.env.OIDC_ISSUER!);
const OIDCClientId = process.env.OIDC_CLIENT_ID ?? "";
const discoveryOptions =
  process.env.NODE_ENV === "development"
    ? {
        execute: [allowInsecureRequests],
      }
    : undefined;

let configuration: Configuration | undefined;

export async function getOidcConfiguration() {
  if (!configuration) {
    configuration = await discovery(
      issuer,
      OIDCClientId,
      undefined,
      undefined,
      discoveryOptions,
    );
  }

  return configuration;
}

export async function createAuthorizationRequest() {
  const config = await getOidcConfiguration();

  const codeVerifier = randomPKCECodeVerifier();
  const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);
  const state = randomState();

  const authorizationEndpoint = config.serverMetadata().authorization_endpoint;

  if (!authorizationEndpoint) {
    throw new Error("OIDC authorization endpoint is missing");
  }

  const url = new URL(authorizationEndpoint);

  url.searchParams.set("client_id", process.env.OIDC_CLIENT_ID!);
  url.searchParams.set("redirect_uri", process.env.OIDC_REDIRECT_URI!);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return {
    url,
    codeVerifier,
    state,
  };
}
