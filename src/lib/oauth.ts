import type { ProvisionMessage } from "@/types/api";

export interface ProvisionResult {
  url: string;
  anonKey: string;
}

export class ProvisionError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ProvisionError";
    this.code = code;
  }
}

/** Vérifie que les fonctions Cloudflare (échange OAuth) sont bien déployées. */
export async function isProvisioningAvailable(): Promise<boolean> {
  try {
    const response = await fetch("/api/supabase/start?probe=1", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { ok?: boolean };
    return data?.ok === true;
  } catch {
    return false;
  }
}

export interface ProvisionParams {
  slug: string;
  region?: string;
  mode?: "create" | "install";
  projectRef?: string;
}

/**
 * Ouvre la fenêtre OAuth Supabase. Le jeton de gestion ne quitte jamais Cloudflare :
 * la fenêtre renvoie seulement l'URL du projet et la clé anon.
 */
export function startProvisioning(params: ProvisionParams): {
  promise: Promise<ProvisionResult>;
  close: () => void;
} {
  let popup: Window | null = null;
  let settled = false;

  const promise = new Promise<ProvisionResult>((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(watch);
    };
    const fail = (code: string, message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new ProvisionError(code, message));
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as ProvisionMessage | undefined;
      if (!data || typeof data !== "object") return;
      if (data.type === "globe-chat:supabase-ready" && data.payload) {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(data.payload);
      } else if (data.type === "globe-chat:supabase-error") {
        fail(data.code ?? "unknown", data.message ?? "");
      }
    };
    const watch = window.setInterval(() => {
      if (popup?.closed && !settled) {
        window.setTimeout(() => fail("popup_closed", "La fenêtre a été fermée avant la fin."), 700);
      }
    }, 700);
    window.addEventListener("message", onMessage);

    const query = new URLSearchParams({ slug: params.slug });
    if (params.region) query.set("region", params.region);
    if (params.mode === "install") {
      query.set("mode", "install");
      if (params.projectRef) query.set("ref", params.projectRef);
    }
    popup = window.open(
      `/api/supabase/start?${query.toString()}`,
      "globe_chat_oauth",
      "width=560,height=780,popup=yes",
    );
    if (!popup) {
      fail("popup_blocked", "Autorise les fenêtres pop-up pour ce site, puis réessaie.");
    }
  });

  return { promise, close: () => popup?.close() };
}

/** Messages français clairs, chacun avec une action possible. */
export function provisionErrorMessage(code: string, fallback?: string): string {
  switch (code) {
    case "access_denied":
      return "Autorisation refusée dans Supabase. Tu peux réessayer, ou connecter ton Supabase manuellement.";
    case "free_limit":
      return "Limite de projets gratuits atteinte chez Supabase. Archive ou supprime un projet, puis réessaie.";
    case "org_forbidden":
      return "Ton organisation Supabase ne permet pas de créer un projet. Vérifie tes permissions, ou utilise la connexion manuelle.";
    case "oauth_not_configured":
      return "La connexion automatique n’est pas configurée sur ce site (secrets OAuth manquants côté Cloudflare). Utilise la connexion manuelle ci-dessous.";
    case "timeout":
      return "Le projet Supabase met trop de temps à démarrer. Réessaie dans un instant.";
    case "existing":
      return "Impossible d’utiliser ce projet : il n’est pas accessible avec ton compte Supabase.";
    case "state_mismatch":
      return "La vérification anti-CSRF a échoué. Relance la connexion.";
    case "state_expired":
      return "La demande d’autorisation a expiré. Relance la connexion.";
    case "token_exchange":
      return "L’échange de code OAuth avec Supabase a échoué. Réessaie.";
    case "sql_failed":
      return "L’installation du schéma a échoué dans ton projet. Réessaie, ou utilise la connexion manuelle (SQL copiable).";
    case "popup_closed":
      return "La fenêtre Supabase a été fermée avant la fin. Tu peux réessayer.";
    default:
      return fallback && fallback.trim() ? fallback : "La connexion à Supabase a échoué. Réessaie.";
  }
}
