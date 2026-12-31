import { useState } from "react";
import { LanguagePicker } from "@/components/chat/LanguagePicker";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Badge } from "@/components/ui/Badge";
import { messageForAppError } from "@/lib/errors";
import { useGroupStore } from "@/stores/useGroupStore";
import { useSessionStore } from "@/stores/useSessionStore";

export function LanguageSettings() {
  const slug = useGroupStore((s) => s.slug);
  const backend = useGroupStore((s) => s.backend);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const choose = async (label: string, key: string) => {
    if (!backend || !session) return;
    setSaving(true);
    setError(null);
    try {
      await backend.updateMember(session.memberId, { languageLabel: label, languageKey: key });
      useSessionStore.getState().updateSession(session.slug, { languageLabel: label, languageKey: key });
      await useGroupStore.getState().refreshMembers();
      setChanging(false);
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-ink">Ma langue</h3>
      {session ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{session.languageLabel}</p>
            <p className="truncate text-[11px] text-muted">clé de cache : {session.languageKey}</p>
          </div>
          <Badge variant="soft">{changing ? "Modification" : "Langue active"}</Badge>
        </div>
      ) : null}

      {!changing ? (
        <button
          type="button"
          onClick={() => setChanging(true)}
          className="text-sm font-medium text-primary underline underline-offset-2 hover:text-primary-hover"
        >
          Changer ma langue
        </button>
      ) : (
        <div className="space-y-3">
          <LanguagePicker
            selectedKey={session?.languageKey}
            onSelect={(label, key) => void choose(label, key)}
            compact
            autoFocus
          />
          <p className="text-[11px] leading-relaxed text-muted">
            {saving
              ? "Enregistrement…"
              : "Les traductions déjà en cache pour la nouvelle langue s’affichent immédiatement. Le reste se traduit à l’écran, par lots de dix, avec ta clé."}
          </p>
        </div>
      )}

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <p className="border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
        Liste mondiale cherchable et champ libre : « Français », « English US », « Español de México » ou «
        Português BR » sont tous valides. Les variantes gardent leur propre cache.
      </p>
    </div>
  );
}
