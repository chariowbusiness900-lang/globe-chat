import { Check, Link2, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { buildInviteUrl } from "@/lib/inviteLink";
import { messageForAppError } from "@/lib/errors";
import { useGroupStore } from "@/stores/useGroupStore";
import { useUIStore } from "@/stores/useUIStore";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import type { InviteConfig } from "@/types/api";

/**
 * Le lien EST la clé du groupe : slug long + config publique encodée dans le fragment.
 * Rien n'est enregistré chez ASSVA Code.
 */
export function InviteLink({
  slug,
  config,
  canRegenerate,
}: {
  slug: string;
  config: InviteConfig;
  canRegenerate?: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestConfirm = useUIStore((s) => s.requestConfirm);
  const rotateSlug = useGroupStore((s) => s.rotateSlug);
  const url = useMemo(() => buildInviteUrl(slug, config), [slug, config]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copie impossible. Sélectionne le lien et copie-le à la main.");
    }
  };

  const regenerate = () => {
    requestConfirm({
      title: "Régénérer le lien d’invitation ?",
      body: "L’ancien lien deviendra invalide immédiatement. Les personnes déjà dans le groupe restent dans le groupe.",
      confirmLabel: "Régénérer le lien",
      danger: true,
      onConfirm: async () => {
        setRotating(true);
        setError(null);
        try {
          const newSlug = await rotateSlug();
          // Le chef reste dans SON groupe : l'URL suit le nouveau lien, l'ancien est mort.
          navigate(`/g/${newSlug}${location.hash}`, { replace: true });
        } catch (caught) {
          setError(messageForAppError(caught));
        } finally {
          setRotating(false);
        }
      },
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-stretch gap-2">
        <code className="scrollbar-thin min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-xl border border-line bg-bg px-3 py-3 text-xs leading-5 text-muted">
          {url}
        </code>
        <Button variant="secondary" size="md" onClick={() => void copy()} aria-label="Copier le lien">
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
          {copied ? "Copié" : "Copier"}
        </Button>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        Toute personne avec ce lien peut entrer. Régénère le lien pour révoquer l’accès.
        {config.m === "supabase"
          ? " Le lien contient l’URL et la clé publique de la base du chef : traite-le comme la clé du groupe."
          : " Ce groupe de démonstration vit uniquement dans ce navigateur."}
      </p>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {canRegenerate ? (
        <Button variant="secondary" size="sm" onClick={regenerate} disabled={rotating}>
          <RefreshCw className={rotating ? "h-3.5 w-3.5 animate-gc-spin" : "h-3.5 w-3.5"} />
          Régénérer le lien
        </Button>
      ) : null}
    </div>
  );
}
