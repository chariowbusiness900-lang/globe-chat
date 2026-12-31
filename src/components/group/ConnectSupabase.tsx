import { ChevronRight, Database, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DEFAULT_SUPABASE_REGION, SUPABASE_REGIONS } from "@/lib/constants";
import { messageForAppError } from "@/lib/errors";
import {
  isProvisioningAvailable,
  provisionErrorMessage,
  ProvisionError,
  startProvisioning,
} from "@/lib/oauth";
import type { InviteConfig } from "@/types/api";
import { ManualConnect } from "./ManualConnect";

const STEPS = [
  "Autorisation dans Supabase",
  "Création du projet",
  "Installation des tables, RLS, anti-spam, temps réel",
  "Récupération de l’URL et de la clé publique",
];

/**
 * Parcours par défaut du chef : un bouton, zéro copier-coller.
 * Le jeton OAuth est jeté par la fonction Cloudflare à la fin de l'installation.
 */
export function ConnectSupabase({
  slug,
  onReady,
}: {
  slug: string;
  onReady: (config: InviteConfig) => void;
}) {
  const [region, setRegion] = useState<string>(DEFAULT_SUPABASE_REGION);
  const [phase, setPhase] = useState<"idle" | "probing" | "waiting">("idle");
  const [error, setError] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const connect = async () => {
    setError(null);
    setPhase("probing");
    const available = await isProvisioningAvailable();
    if (!available) {
      setPhase("idle");
      setAdvancedOpen(true);
      setError(
        "La connexion automatique n’est disponible qu’une fois le site déployé sur Cloudflare Pages (fonctions + secrets OAuth). En attendant : connecte ton Supabase manuellement ci-dessous, ou essaie la base locale de démonstration.",
      );
      return;
    }
    setPhase("waiting");
    try {
      const { promise } = startProvisioning({ slug, region });
      const result = await promise;
      onReady({ v: 1, m: "supabase", u: result.url, k: result.anonKey });
    } catch (caught) {
      setPhase("idle");
      setError(
        caught instanceof ProvisionError
          ? provisionErrorMessage(caught.code, caught.message)
          : messageForAppError(caught),
      );
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-ink">
            <Database className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold tracking-tight text-title">
              Ta base de données, chez toi
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Globe Chat installe les tables dans ton Supabase, puis oublie l’accès à ton compte. Révocable à
              tout moment dans Supabase. Les messages, les membres et les traductions vivent dans ta base,
              jamais chez ASSVA Code.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Région proposée pour le projet
            </span>
            <select
              value={region}
              onChange={(event) => setRegion(event.target.value)}
              disabled={phase !== "idle"}
              className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-primary focus:outline-none disabled:opacity-60"
            >
              {SUPABASE_REGIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <Button className="w-full" onClick={() => void connect()} disabled={phase !== "idle"}>
            {phase === "idle" ? (
              <Database className="h-4 w-4" />
            ) : (
              <Loader2 className="h-4 w-4 animate-gc-spin" />
            )}
            {phase === "probing" ? "Vérification…" : "Connecter Supabase"}
          </Button>

          {phase === "waiting" ? (
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-sm font-medium text-ink">Termine l’autorisation dans la fenêtre ouverte.</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                L’installation prend généralement une à deux minutes. Ne ferme pas la fenêtre.
              </p>
              <ul className="mt-3 space-y-2">
                {STEPS.map((step, index) => (
                  <li key={step} className="flex items-center gap-2 text-xs text-muted">
                    {index === 0 ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-gc-spin text-primary" />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border border-line" />
                    )}
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Card>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <button
        type="button"
        onClick={() => setAdvancedOpen((value) => !value)}
        className="flex items-center gap-1.5 px-1 text-sm font-medium text-muted transition-colors hover:text-primary"
      >
        <ChevronRight
          className={advancedOpen ? "h-4 w-4 rotate-90 transition-transform" : "h-4 w-4 transition-transform"}
        />
        Options avancées (connexion manuelle, base locale de démonstration)
      </button>

      {advancedOpen ? <ManualConnect onReady={onReady} /> : null}
    </div>
  );
}
