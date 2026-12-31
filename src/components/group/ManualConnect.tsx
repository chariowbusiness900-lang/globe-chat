import { Check, Copy } from "lucide-react";
import { useState } from "react";
import installSql from "../../../supabase/install.sql?raw";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { InviteConfig } from "@/types/api";

/** Option avancée repliée : jamais le défaut. Connexion manuelle + base locale de démo. */
export function ManualConnect({ onReady }: { onReady: (config: InviteConfig) => void }) {
  const [manualUrl, setManualUrl] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(installSql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      setCopiedSql(false);
    }
  };

  const useManual = () => {
    setError(null);
    const url = manualUrl.trim().replace(/\/+$/, "");
    const key = manualKey.trim();
    if (!/^https?:\/\//i.test(url)) {
      setError("L’URL doit ressembler à https://xxxx.supabase.co");
      return;
    }
    try {
      new URL(url);
    } catch {
      setError("URL Supabase invalide.");
      return;
    }
    if (!key) {
      setError("Colle la clé anon de ton projet Supabase.");
      return;
    }
    onReady({ v: 1, m: "supabase", u: url, k: key });
  };

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h3 className="text-sm font-semibold text-ink">Connecter manuellement</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Colle le SQL ci-dessous dans le SQL Editor de ton projet Supabase, puis renseigne son URL et sa clé
          anon (Project Settings → API). Jamais de clé service_role.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          value={manualUrl}
          onChange={(event) => setManualUrl(event.target.value)}
          placeholder="https://xxxx.supabase.co"
          className="h-11 rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          aria-label="URL du projet Supabase"
        />
        <input
          value={manualKey}
          onChange={(event) => setManualKey(event.target.value)}
          placeholder="Clé anon (publique)"
          className="h-11 rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          aria-label="Clé anon Supabase"
        />
      </div>
      <div className="relative">
        <pre className="scrollbar-thin max-h-36 overflow-auto rounded-xl border border-line bg-bg p-3 text-[11px] leading-relaxed text-muted">
          {installSql.trim().split("\n").slice(0, 14).join("\n")}
          {"\n"}…
        </pre>
        <Button
          variant="secondary"
          size="sm"
          className="absolute right-2 top-2"
          onClick={() => void copySql()}
        >
          {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedSql ? "SQL copié" : "Copier le SQL"}
        </Button>
      </div>
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
      <Button variant="secondary" className="w-full" onClick={useManual}>
        Utiliser ce Supabase
      </Button>

      <div className="border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">Essayer sans base (démo locale)</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Le groupe et ses messages vivent dans ce navigateur uniquement. Pratique pour tester le parcours
          membre avant de brancher ton Supabase.
        </p>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => onReady({ v: 1, m: "local" })}>
          Créer un groupe local de démonstration
        </Button>
      </div>
    </Card>
  );
}
