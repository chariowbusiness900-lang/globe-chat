/**
 * Globe Chat — démarrage de l'OAuth Supabase (Cloudflare Pages Function).
 * Le client_id et le client_secret restent côté Cloudflare (secrets de projet).
 * PKCE + state anti-CSRF sont générés ici et gardés dans des cookies HttpOnly.
 */
interface Env {
  SUPABASE_OAUTH_CLIENT_ID?: string;
  SUPABASE_OAUTH_CLIENT_SECRET?: string;
}

const AUTHORIZE_URL = "https://api.supabase.com/v1/oauth/authorize";
const SLUG_PATTERN = /^[a-z0-9]{8,64}$/;
const REGION_PATTERN = /^[a-z0-9-]{4,24}$/;
const REF_PATTERN = /^[a-z0-9]{16,32}$/;
const COOKIE_MAX_AGE = 600;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randomString(length: number): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }): Promise<Response> {
  const url = new URL(context.request.url);
  const clientId = context.env.SUPABASE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = context.env.SUPABASE_OAUTH_CLIENT_SECRET?.trim();

  // Sonde : le frontend vérifie ainsi que les fonctions OAuth sont déployées.
  if (url.searchParams.get("probe") === "1") {
    return json({ ok: true, configured: Boolean(clientId && clientSecret) });
  }

  if (!clientId || !clientSecret) return json({ error: "oauth_not_configured" }, 500);

  const slug = (url.searchParams.get("slug") ?? "").toLowerCase();
  const region = (url.searchParams.get("region") ?? "eu-west-1").toLowerCase();
  const mode = url.searchParams.get("mode") === "install" ? "install" : "create";
  const ref = (url.searchParams.get("ref") ?? "").toLowerCase();

  if (!SLUG_PATTERN.test(slug)) return json({ error: "bad_slug" }, 400);
  if (mode === "create" && !REGION_PATTERN.test(region)) return json({ error: "bad_region" }, 400);

  const payload = {
    slug,
    region,
    mode,
    ref: REF_PATTERN.test(ref) ? ref : null,
    iat: Date.now(),
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const state = `${randomString(24)}.${encoded}`;

  // PKCE : vérificateur gardé en cookie HttpOnly, challenge envoyé à Supabase.
  const verifier = randomString(64);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = toBase64Url(new Uint8Array(digest));

  const redirectUri = `${url.origin}/api/supabase/callback`;
  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("scope", "all");

  const cookieBase = `Path=/api/supabase; HttpOnly; Secure; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}`;
  const headers = new Headers({ Location: authorize.toString(), "Cache-Control": "no-store" });
  headers.append("Set-Cookie", `gc_oauth_state=${encodeURIComponent(state)}; ${cookieBase}`);
  headers.append("Set-Cookie", `gc_oauth_verifier=${encodeURIComponent(verifier)}; ${cookieBase}`);
  return new Response(null, { status: 302, headers });
}
