import { config } from "../config.js";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

export function buildGoogleAuthUrl(state: string, nonce: string): string {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    prompt: "select_account",
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export async function exchangeGoogleCode(code: string): Promise<GoogleProfile> {
  const body = new URLSearchParams({
    code,
    client_id: config.google.clientId,
    client_secret: config.google.clientSecret,
    redirect_uri: config.google.redirectUri,
    grant_type: "authorization_code",
  });
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error("Google token değişimi başarısız");
  const json = (await res.json()) as { id_token?: string };
  if (!json.id_token) throw new Error("id_token alınamadı");

  const payload = parseJwtPayload(json.id_token);
  const now = Math.floor(Date.now() / 1000);
  const validIss =
    payload.iss === "accounts.google.com" || payload.iss === "https://accounts.google.com";
  if (!validIss) throw new Error("Geçersiz token yayıncısı (iss)");
  if (payload.aud !== config.google.clientId) throw new Error("Geçersiz token hedefi (aud)");
  if (typeof payload.exp !== "number" || payload.exp < now) throw new Error("Token süresi dolmuş");
  if (typeof payload.nonce !== "string" || payload.nonce.length < 8) {
    throw new Error("Geçersiz nonce");
  }
  if (!payload.email) throw new Error("E-posta alınamadı");

  return {
    sub: String(payload.sub),
    email: String(payload.email),
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : undefined,
  };
}

function parseJwtPayload(idToken: string): Record<string, unknown> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Bozuk id_token");
  const json = Buffer.from(parts[1], "base64url").toString("utf8");
  return JSON.parse(json) as Record<string, unknown>;
}
