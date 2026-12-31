import { Database, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/**
 * Projet Supabase du chef en pause (fréquent en offre gratuite).
 * Aucun réveil automatique n'est promis, aucune autre base n'est utilisée en silence.
 */
export function PausedProjectError({
  projectRef,
  onRetry,
  retrying,
}: {
  projectRef: string | null;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const dashboardUrl = projectRef
    ? `https://supabase.com/dashboard/project/${projectRef}`
    : "https://supabase.com/dashboard";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-16">
      <Card className="w-full p-6 text-center sm:p-8">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-soft-ink">
          <Database className="h-5 w-5" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-title">Le Supabase du chef est en pause</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Les projets gratuits Supabase se mettent en veille après une période sans activité. Le chef du
          groupe doit le réveiller dans son dashboard, puis toi, tu réessaies ici.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Globe Chat ne réveille rien tout seul et ne basculera jamais sur une autre base.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <a href={dashboardUrl} target="_blank" rel="noreferrer">
            <Button variant="secondary" className="w-full sm:w-auto">
              <ExternalLink className="h-4 w-4" />
              Ouvrir le dashboard Supabase
            </Button>
          </a>
          <Button onClick={onRetry} disabled={retrying}>
            <RefreshCw className={retrying ? "h-4 w-4 animate-gc-spin" : "h-4 w-4"} />
            Réessayer
          </Button>
        </div>
      </Card>
    </div>
  );
}
