import { Database, Loader2 } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { messageForAppError } from "@/lib/errors";
import {
  isProvisioningAvailable,
  provisionErrorMessage,
  ProvisionError,
  startProvisioning,
} from "@/lib/oauth";
import { useGroupStore } from "@/stores/useGroupStore";

/** Bouton chef : relance OAuth, réinstalle le schéma (idempotent), jette le jeton. */
export function GroupMaintenance() {
  const slug = useGroupStore((s) => s.slug);
  const backend = useGroupStore((s) => s.backend);
  const [reinstalling, setReinstalling] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reinstall = async () => {
    setError(null);
    setMessage(null);
    setReinstalling(true);
    try {
      const available = await isProvisioningAvailable();
      if (!available) {
        throw new Error(
          "La réinstallation automatique n’est disponible que sur le site déployé sur Cloudflare Pages.",
        );
      }
      const { promise } = startProvisioning({
        slug: slug ?? "",
        mode: "install",
        projectRef: backend?.projectRef() ?? undefined,
      });
      await promise;
      setMessage("Tables réinstallées, aucune donnée perdue. L’accès à ton compte Supabase a été jeté.");
    } catch (caught) {
      setError(
        caught instanceof ProvisionError
          ? provisionErrorMessage(caught.code, caught.message)
          : messageForAppError(caught),
      );
    } finally {
      setReinstalling(false);
    }
  };

  return (
    <section className="space-y-3 border-t border-line pt-5">
      <h3 className="text-sm font-semibold text-ink">Maintenance des tables</h3>
      <p className="text-[11px] leading-relaxed text-muted">
        Relance l’installation du schéma dans ton Supabase (idempotent : tes données restent en place).
        L’accès à ton compte est de nouveau jeté à la fin.
      </p>
      <Button variant="secondary" size="sm" onClick={() => void reinstall()} disabled={reinstalling}>
        {reinstalling ? (
          <Loader2 className="h-3.5 w-3.5 animate-gc-spin" />
        ) : (
          <Database className="h-3.5 w-3.5" />
        )}
        Réinstaller / mettre à jour les tables
      </Button>
      {message ? <ErrorBanner tone="info" message={message} onDismiss={() => setMessage(null)} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
    </section>
  );
}
