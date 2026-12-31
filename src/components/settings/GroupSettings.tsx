import { Check, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { LIMITS } from "@/lib/constants";
import { messageForAppError } from "@/lib/errors";
import { clamp } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { GroupAccessSection } from "./GroupAccessSection";
import { GroupMaintenance } from "./GroupMaintenance";
import { DEFAULT_GROUP_SETTINGS, type GroupSettings as GroupSettingsModel } from "@/types/settings";

export function GroupSettings() {
  const group = useGroupStore((s) => s.group);
  const backendMode = useGroupStore((s) => s.backend?.mode ?? null);
  const patchGroup = useGroupStore((s) => s.patchGroup);

  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [draft, setDraft] = useState<GroupSettingsModel>(group?.settings ?? DEFAULT_GROUP_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedGroupId = useRef<string | null>(null);

  useEffect(() => {
    if (!group || loadedGroupId.current === group.id) return;
    loadedGroupId.current = group.id;
    setName(group.name);
    setDescription(group.description ?? "");
    setDraft(group.settings);
  }, [group]);

  const update = <K extends keyof GroupSettingsModel>(key: K, value: GroupSettingsModel[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (!group) return;
    setSaving(true);
    setError(null);
    try {
      await patchGroup({
        name: name.trim() || group.name,
        description: description.trim() ? description.trim() : null,
        settings: {
          ...draft,
          maxMessageLength: clamp(draft.maxMessageLength || 2000, 100, LIMITS.maxMessageLength),
          maxMessagesPerMinute: clamp(draft.maxMessagesPerMinute || 12, 1, LIMITS.maxMessagesPerMinute),
          ownerKey: draft.shareOwnerKey ? (draft.ownerKey?.trim() ? draft.ownerKey.trim() : null) : null,
        },
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-[11px] leading-relaxed text-muted">
        Réservé au chef du groupe. Tout est modifiable à tout moment.
      </p>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Le groupe</h3>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Nom</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={LIMITS.maxGroupNameLength}
            className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={LIMITS.maxDescriptionLength}
            rows={2}
            className="w-full resize-none rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </label>
      </section>

      <GroupAccessSection draft={draft} update={update} />

      <section className="space-y-3 border-t border-line pt-5">
        <h3 className="text-sm font-semibold text-ink">Limites anti-spam</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Longueur max d’un message</span>
            <input
              type="number"
              min={100}
              max={LIMITS.maxMessageLength}
              value={draft.maxMessageLength}
              onChange={(event) => update("maxMessageLength", Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Messages max par minute</span>
            <input
              type="number"
              min={1}
              max={LIMITS.maxMessagesPerMinute}
              value={draft.maxMessagesPerMinute}
              onChange={(event) => update("maxMessagesPerMinute", Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </label>
        </div>
        <p className="text-[11px] leading-relaxed text-muted">
          Ces limites sont aussi appliquées côté base par des triggers SQL : impossible de les contourner.
        </p>
      </section>

      <section className="space-y-3 border-t border-line pt-5">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2.5">
          <div>
            <p className="text-sm text-ink">Traduire pour les membres sans clé</p>
            <p className="text-[11px] text-muted">Avec ta clé, tu assumes le quota.</p>
          </div>
          <Toggle
            checked={draft.shareOwnerKey}
            onChange={(next) => update("shareOwnerKey", next)}
            label="Partager la clé du chef"
          />
        </div>
        {draft.shareOwnerKey ? (
          <>
            <input
              value={draft.ownerKey ?? ""}
              onChange={(event) => update("ownerKey", event.target.value)}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Colle ta clé Google AI Studio"
              className="h-11 w-full rounded-xl border border-line bg-card px-3 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
            <p className="text-[11px] leading-relaxed text-muted">
              La clé est enregistrée dans TA base Supabase pour que les membres sans clé puissent traduire à
              la demande. Elle n’est jamais envoyée à ASSVA Code. Désactive l’option pour la retirer de la
              base.
            </p>
          </>
        ) : null}
      </section>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="flex items-center gap-3">
        <Button onClick={() => void save()} disabled={saving}>
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? "Réglages enregistrés" : saving ? "Enregistrement…" : "Enregistrer les réglages"}
        </Button>
      </div>

      {backendMode === "supabase" ? <GroupMaintenance /> : null}
    </div>
  );
}
