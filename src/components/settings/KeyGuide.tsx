import { ExternalLink, Loader2 } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { AISTUDIO_KEYS_URL } from "@/lib/constants";
import { geminiErrorMessage, listModels, pickDefaultModel } from "@/lib/gemini";
import { useSessionStore } from "@/stores/useSessionStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUIStore } from "@/stores/useUIStore";

/**
 * Guide en 2 étapes, demandé uniquement au premier besoin de traduire.
 * "Passer" laisse lire l'original sans jamais redemander.
 */
export function KeyGuide() {
  const open = useUIStore((s) => s.keyGuideOpen);
  const setOpen = useUIStore((s) => s.setKeyGuideOpen);
  const openSettings = useUIStore((s) => s.openSettings);
  const setApiKey = useSessionStore((s) => s.setApiKey);
  const setSetting = useSettingsStore((s) => s.set);

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    setDraft("");
    setOpen(false);
  };

  const save = async () => {
    const key = draft.trim();
    if (!key || busy) return;
    setBusy(true);
    setError(null);
    try {
      const models = await listModels(key);
      const picked = pickDefaultModel(models);
      setApiKey(key);
      setSetting("geminiModel", null);
      setSetting("keyGuideDismissed", false);
      if (!picked) setError("Clé valide, mais aucun modèle de traduction n’est disponible pour ce compte.");
      else close();
    } catch (caught) {
      setError(geminiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    setSetting("keyGuideDismissed", true);
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Traduire avec ta clé gratuite"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" size="sm" onClick={skip}>
            Passer pour rester en original
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              close();
              openSettings("key");
            }}
          >
            Ouvrir les réglages de la clé
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-muted">
          Pour traduire un message qui n’est pas encore en cache, Globe Chat appelle Google avec TA clé. Une
          seule fois par message et par langue : ensuite, tout le groupe lit gratuitement.
        </p>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-soft text-[10px] font-semibold text-soft-ink">
              1
            </span>
            Crée ta clé sur Google AI Studio
          </div>
          <a href={AISTUDIO_KEYS_URL} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Obtenir ma clé API gratuite
            </Button>
          </a>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-soft text-[10px] font-semibold text-soft-ink">
              2
            </span>
            Colle ta clé ici
          </div>
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Colle ta clé telle quelle"
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
            <Button onClick={() => void save()} disabled={!draft.trim() || busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-gc-spin" /> : null}
              Vérifier
            </Button>
          </div>
        </div>

        {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

        <p className="text-[11px] leading-relaxed text-muted">
          Ta clé reste sur cet appareil et n’est envoyée qu’à Google. Sans clé, tu continues à lire : les
          traductions en cache s’affichent, le reste apparaît en original.
        </p>
      </div>
    </Modal>
  );
}
