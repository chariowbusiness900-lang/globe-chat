/**
 * Globe Chat — callback OAuth Supabase (Cloudflare Pages Function).
 * Échange code → jeton, installe le schéma dans le projet du chef, récupère
 * l'URL + la clé anon, puis JETTE le jeton. Rien n'est stocké côté serveur.
 * Aucune clé service_role n'est demandée, récupérée ni stockée.
 */
import { INSTALL_SQL } from "./installSql";

interface Env {
  SUPABASE_OAUTH_CLIENT_ID?: string;
  SUPABASE_OAUTH_CLIENT_SECRET?: string;
}

interface StatePayload {
  slug: string;
  region: string;
  mode: "create" | "install";
  ref: string | null;
  iat: number;
}

class ProvisionFailure extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "ProvisionFailure";
    this.code = code;
  }
}

const API_BASE = "https://api.supabase.com";
const COOKIE_CLEAR = [
  "gc_oauth_state=; Path=/api/supabase; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  "gc_oauth_verifier=; Path=/api/supabase; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
];

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Autorisation refusée dans Supabase.",
  oauth_not_configured: "Les secrets OAuth Supabase ne sont pas configurés sur ce site.",
  state_mismatch: "La vérification anti-CSRF a échoué. Relance la connexion.",
  state_expired: "La demande a expiré. Relance la connexion.",
  token_exchange: "L’échange de code OAuth avec Supabase a échoué.",
  org_forbidden: "Ton organisation Supabase ne permet pas de créer un projet.",
  free_limit: "Limite de projets gratuits atteinte chez Supabase.",
  existing: "Ce projet Supabase n’est pas accessible avec ton compte.",
  timeout: "Le projet Supabase met trop de temps à démarrer.",
  sql_failed: "L’installation du schéma a échoué dans ton projet.",
  unknown: "La connexion à Supabase a échoué.",
};

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  header.split(";").forEach((part) => {
    const index = part.indexOf("=");
    if (index === -1) return;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  });
  return out;
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const withPadding = padded + "=".repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function decodeState(state: string): StatePayload | null {
  const separator = state.indexOf(".");
  if (separator === -1) return null;
  try {
    const payload = JSON.parse(fromBase64Url(state.slice(separator + 1))) as StatePayload;
    if (!payload || typeof payload !== "object" || typeof payload.iat !== "number") return null;
    return payload;
  } catch {
    return null;
  }
}

function randomPassword(): string {
  const alphabet = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(40);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return `${out}Aa1!`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function htmlResponse(origin: string, message: string, script: string): Response {
  const body = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Globe Chat — Supabase</title>
<style>
  body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; background: #eff6ff; color: #0b1220; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
  @media (prefers-color-scheme: dark) { body { background: #050b1a; color: #eff6ff; } main { background: #0a152e; border-color: #1a2b52; } p { color: #94a3b8; } }
  main { max-width: 460px; background: #fff; border: 1px solid #dbeafe; border-radius: 16px; padding: 28px; text-align: center; }
  h1 { font-size: 17px; letter-spacing: -0.01em; color: #2563eb; margin: 0 0 10px; }
  p { font-size: 14px; line-height: 1.6; color: #475569; margin: 0; }
</style>
</head>
<body>
<main>
  <h1>Globe Chat — Supabase</h1>
  <p>${escapeHtml(message)}</p>
</main>
<script>${script}</script>
</body>
</html>`;
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  COOKIE_CLEAR.forEach((cookie) => headers.append("Set-Cookie", cookie));
  return new Response(body, { status: 200, headers });
}

function successResponse(origin: string, payload: { url: string; anonKey: string }): Response {
  const safePayload = JSON.stringify(payload).replace(/</g, "\\u003c");
  const script = `
    window.opener && window.opener.postMessage(
      { type: "globe-chat:supabase-ready", payload: ${safePayload} },
      ${JSON.stringify(origin)}
    );
    window.close();
  `;
  return htmlResponse(
    origin,
    "Ton Supabase est prêt : tables, RLS, anti-spam et temps réel installés. L’accès à ton compte a été jeté. Tu peux fermer cette fenêtre.",
    script,
  );
}

function errorResponse(origin: string, code: string): Response {
  const message = ERROR_MESSAGES[code] ?? ERROR_MESSAGES.unknown;
  const safe = JSON.stringify({ type: "globe-chat:supabase-error", code, message }).replace(/</g, "\\u003c");
  const script = `
    window.opener && window.opener.postMessage(${safe}, ${JSON.stringify(origin)});
    setTimeout(function () { window.close(); }, 1400);
  `;
  return htmlResponse(origin, message, script);
}

interface ApiKeyRow {
  name?: string;
  type?: string;
  api_key?: string;
  apiKey?: string;
}

function pickAnonKey(data: unknown): string | null {
  if (!Array.isArray(data)) return null;
  const rows = data as ApiKeyRow[];
  const read = (row: ApiKeyRow | undefined) => row?.api_key ?? row?.apiKey ?? null;
  const candidates = [
    rows.find((row) => row.name === "anon"),
    rows.find((row) => row.type === "anon"),
    rows.find((row) => row.type === "publishable"),
    rows.find((row) => row.name === "publishable"),
  ];
  for (const candidate of candidates) {
    const value = read(candidate);
    if (value) return value;
  }
  return null;
}

async function provision(
  accessToken: string,
  state: StatePayload,
): Promise<{ url: string; anonKey: string }> {
  const api = (path: string, init?: RequestInit) =>
    fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

  let ref: string;

  if (state.mode === "install" && state.ref) {
    const res = await api(`/v1/projects/${state.ref}`);
    if (res.status === 403 || res.status === 404) throw new ProvisionFailure("existing");
    if (!res.ok) throw new ProvisionFailure("unknown");
    ref = state.ref;
  } else {
    const orgsRes = await api("/v1/organizations");
    if (orgsRes.status === 403) throw new ProvisionFailure("org_forbidden");
    if (!orgsRes.ok) throw new ProvisionFailure("unknown");
    const orgs = (await orgsRes.json()) as Array<{ id?: string }>;
    const org = Array.isArray(orgs) ? orgs[0] : undefined;
    if (!org?.id) throw new ProvisionFailure("org_forbidden");

    const createRes = await api("/v1/projects", {
      method: "POST",
      body: JSON.stringify({
        organization_id: org.id,
        name: `globe-chat-${state.slug.slice(0, 6)}`,
        db_pass: randomPassword(),
        region: state.region,
      }),
    });
    if (!createRes.ok) {
      const detail = (await createRes.text().catch(() => "")).toLowerCase();
      if (createRes.status === 403) throw new ProvisionFailure("org_forbidden");
      if (
        createRes.status === 402 ||
        detail.includes("limit") ||
        detail.includes("quota") ||
        detail.includes("maximum")
      ) {
        throw new ProvisionFailure("free_limit");
      }
      throw new ProvisionFailure("unknown");
    }
    const created = (await createRes.json()) as { id?: string };
    if (!created.id) throw new ProvisionFailure("unknown");
    ref = created.id;

    // Attente du statut actif (5 s × 30 = 150 s maximum).
    let healthy = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await sleep(5000);
      const statusRes = await api(`/v1/projects/${ref}`);
      if (!statusRes.ok) continue;
      const info = (await statusRes.json()) as { status?: string };
      if (info.status === "ACTIVE_HEALTHY") {
        healthy = true;
        break;
      }
      if (info.status === "INACTIVE" || info.status === "PAUSED" || info.status === "REMOVED") break;
    }
    if (!healthy) throw new ProvisionFailure("timeout");
  }

  // Installation idempotente du schéma (tables, index, RLS, triggers, temps réel).
  const sqlRes = await api(`/v1/projects/${ref}/database/query`, {
    method: "POST",
    body: JSON.stringify({ query: INSTALL_SQL }),
  });
  if (!sqlRes.ok) throw new ProvisionFailure("sql_failed");

  // URL + clé anon uniquement (jamais de clé service_role).
  const keysRes = await api(`/v1/projects/${ref}/api-keys?reveal=true`);
  if (!keysRes.ok) throw new ProvisionFailure("unknown");
  const anonKey = pickAnonKey(await keysRes.json());
  if (!anonKey) throw new ProvisionFailure("unknown");

  return { url: `https://${ref}.supabase.co`, anonKey };
}

async function exchangeCode(
  origin: string,
  code: string,
  verifier: string,
  clientId: string,
  clientSecret: string,
): Promise<string> {
  try {
    const tokenRes = await fetch(`${API_BASE}/v1/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${origin}/api/supabase/callback`,
        code_verifier: verifier,
        client_id: clientId,
      }).toString(),
    });
    if (!tokenRes.ok) throw new ProvisionFailure("token_exchange");
    const token = (await tokenRes.json()) as { access_token?: string };
    if (!token.access_token) throw new ProvisionFailure("token_exchange");
    return token.access_token;
  } catch (error) {
    if (error instanceof ProvisionFailure) throw error;
    throw new ProvisionFailure("token_exchange");
  }
}

export async function onRequestGet(context: { request: Request; env: Env }): Promise<Response> {
  const url = new URL(context.request.url);
  const origin = url.origin;
  const clientId = context.env.SUPABASE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = context.env.SUPABASE_OAUTH_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) return errorResponse(origin, "oauth_not_configured");

  const providerError = url.searchParams.get("error");
  if (providerError) {
    return errorResponse(origin, providerError === "access_denied" ? "access_denied" : "unknown");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookies = parseCookies(context.request.headers.get("Cookie") ?? "");
  const expectedState = cookies.gc_oauth_state;
  const verifier = cookies.gc_oauth_verifier;

  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    return errorResponse(origin, "state_mismatch");
  }
  const payload = decodeState(state);
  if (!payload || Date.now() - payload.iat > 10 * 60 * 1000) {
    return errorResponse(origin, "state_expired");
  }

  // Échange code → jeton, entièrement côté Cloudflare. Le jeton reste local à cette requête.
  try {
    const accessToken = await exchangeCode(origin, code, verifier, clientId, clientSecret);
    const result = await provision(accessToken, payload);
    return successResponse(origin, result);
  } catch (error) {
    return errorResponse(origin, error instanceof ProvisionFailure ? error.code : "unknown");
  }
  // Fin de la requête : access_token et refresh_token sont oubliés (aucun stockage).
}
