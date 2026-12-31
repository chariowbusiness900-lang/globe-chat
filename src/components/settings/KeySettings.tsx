import { Check, ExternalLink, KeyRound, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { AISTUDIO_KEYS_URL, STORAGE_KEYS } from "@/lib/constants";
import { geminiErrorMessage, listModels, pickDefaultModel, type GeminiModel } from "@/lib/gemini";
import { maskSecret } from "@/lib/utils";
import { useSessionStore } from "@/stores/useSessionStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUIStore } from "@/stores/useUIStore";

export function KeySettings() {
  const apiKey = useSessionStore((s) => s.apiKey);
  const setApiKey = useSessionStore((s) => s.setApiKey);
  const geminiModel = useSettingsStore((s) => s.geminiModel);
  const setSetting = useSettingsStore((s) => s.set);
  const requestConfirm = useUIStore((s) => s.requestConfirm);

  const [draft, setDraft] = useState("");
  const [testing, setTesting] = useState(false);
  const [models, setModels] = useState<GeminiModel[]>([]);
  const [valid, setValid] = useState<boolean | null>(null);
  const [autoModel, setAutoModel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runTest = useCallback(async (key: string) => {
    setTesting(true);
    setError(null);
    setValid(null);
    try {
      const list = await listModels(key);
      setModels(list);
      setAutoModel(pickDefaultModel(list));
      setValid(true);
    } catch (caught) {
      setValid(false);
      setModels([]);
      setError(geminiErrorMessage(caught));
    } finally {
      setTesting(false);
    }
  }, []);

  useEffect(() => {
    if (apiKey) void runTest(apiKey);
  }, [apiKey, runTest]);

  const save = () => {
    const key = draft.trim();
    if (!key) return;
    setApiKey(key);
    setDraft("");
  };

  const remove = () => {
    requestConfirm({
      title: "Supprimer ma clé de cet appareil ?",
      body: "Tu pourras toujours lire les traductions en cache. Il faudra une clé pour traduire du nouveau contenu.",
      confirmLabel: "Supprimer la clé",
      danger: true,
      onConfirm: () => {
        setApiKey(null);
        setModels([]);
        setValid(null);
        setError(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-ink">
          <KeyRound className="h-4 w-4" />
        </span>
        <p className="text-xs leading-relaxed text-muted">
          Ta clé Google AI Studio reste sur cet appareil, dans localStorage « {STORAGE_KEYS.apiKey} ». Elle
          n’est envoyée qu’à Google (header x-goog-api-key), jamais à ASSVA Code, jamais dans une URL.
        </p>
      </div>

      {apiKey ? (
        <div className="rounded-xl border border-line bg-bg p-3">
          <div className="flex items-center justify-between gap-3">
            <code className="text-sm font-medium text-ink">{maskSecret(apiKey)}</code>
            {valid === true ? (
              <Badge variant="soft">
                <Check className="h-3 w-3" />
                Clé valide
              </Badge>
            ) : valid === false ? (
              <Badge variant="muted">Clé à vérifier</Badge>
            ) : (
              <Badge variant="muted">Vérification…</Badge>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => void runTest(apiKey)} disabled={testing}>
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-gc-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Retester
            </Button>
            <Button variant="secondary" size="sm" onClick={remove}>
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer la clé
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Colle ta clé Google AI Studio</span>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Colle ta clé telle quelle"
              className="h-11 w-full rounded-xl border border-line bg-card px-3 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </label>
          <Button size="sm" onClick={save} disabled={!draft.trim()}>
            Enregistrer et vérifier
          </Button>
          <p className="text-[11px] leading-relaxed text-muted">
            Aucun préfixe, aucune longueur imposée : c’est Google qui valide la clé.
          </p>
        </div>
      )}

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {apiKey && valid && models.length > 0 ? (
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Modèle de traduction</span>
          <select
            value={geminiModel ?? ""}
            onChange={(event) =>
              setSetting("geminiModel", event.target.value === "" ? null : event.target.value)
            }
            className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-primary focus:outline-none"
          >
            <option value="">Automatique ({autoModel ?? "flash le plus récent"})</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label} — {model.id}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block text-[11px] leading-relaxed text-muted">
            Liste récupérée depuis ta clé. Aucun nom de modèle n’est codé en dur : le défaut est le modèle
            flash le plus récent disponible.
          </span>
        </label>
      ) : null}

      <div className="space-y-2 border-t border-line pt-5">
        <h3 className="text-sm font-semibold text-ink">Obtenir une clé gratuite</h3>
        <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-muted">
          <li>Ouvre Google AI Studio avec ton compte Google.</li>
          <li>Clique sur « Créer une clé API », puis copie-la telle quelle ici.</li>
        </ol>
        <a href={AISTUDIO_KEYS_URL} target="_blank" rel="noreferrer">
          <Button variant="secondary" size="sm">
            <ExternalLink className="h-3.5 w-3.5" />
            Obtenir ma clé API gratuite
          </Button>
        </a>
      </div>
    </div>
  );
}
