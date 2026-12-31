import { LIMITS } from "@/lib/constants";
import { LanguagePicker } from "@/components/chat/LanguagePicker";

export interface IdentityDraft {
  name: string;
  description: string;
  nickname: string;
  language: { label: string; key: string } | null;
}

/** Étape 1 du wizard : le groupe, mon pseudo (optionnel), ma langue (libre). */
export function WizardIdentityStep({
  draft,
  onChange,
}: {
  draft: IdentityDraft;
  onChange: (patch: Partial<IdentityDraft>) => void;
}) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Nom du groupe</span>
        <input
          value={draft.name}
          onChange={(event) => onChange({ name: event.target.value })}
          maxLength={LIMITS.maxGroupNameLength}
          placeholder="Ex. : Café du monde"
          className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Description (optionnelle)</span>
        <textarea
          value={draft.description}
          onChange={(event) => onChange({ description: event.target.value })}
          maxLength={LIMITS.maxDescriptionLength}
          rows={2}
          placeholder="À quoi sert ce groupe ?"
          className="w-full resize-none rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Ton pseudo (optionnel)</span>
        <input
          value={draft.nickname}
          onChange={(event) => onChange({ nickname: event.target.value })}
          maxLength={LIMITS.maxNicknameLength}
          placeholder="Laisse vide pour rester masqué"
          className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </label>
      <div>
        <span className="mb-1.5 block text-xs font-medium text-muted">Ta langue</span>
        {draft.language ? (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-primary/30 bg-soft px-3 py-2 text-sm">
            <span className="font-medium text-soft-ink">{draft.language.label}</span>
            <button
              type="button"
              onClick={() => onChange({ language: null })}
              className="text-xs font-medium text-soft-ink underline underline-offset-2"
            >
              Changer
            </button>
          </div>
        ) : null}
        <LanguagePicker
          selectedKey={draft.language?.key}
          onSelect={(label, key) => onChange({ language: { label, key } })}
          compact
        />
      </div>
      <p className="text-[11px] leading-relaxed text-muted">
        Aucune langue imposée : chacun choisit la sienne, et sa variante.
      </p>
    </div>
  );
}
