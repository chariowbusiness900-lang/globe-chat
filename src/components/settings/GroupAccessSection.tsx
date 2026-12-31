import { Segmented } from "@/components/ui/Segmented";
import { Toggle } from "@/components/ui/Toggle";
import type { GroupSettings as GroupSettingsModel, InviteMode, WriteMode } from "@/types/settings";

/** Section « Accès » des réglages du chef : historique, écriture, partage du lien. */
export function GroupAccessSection({
  draft,
  update,
}: {
  draft: GroupSettingsModel;
  update: <K extends keyof GroupSettingsModel>(key: K, value: GroupSettingsModel[K]) => void;
}) {
  return (
    <section className="space-y-3 border-t border-line pt-5">
      <h3 className="text-sm font-semibold text-ink">Accès</h3>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2.5">
        <div>
          <p className="text-sm text-ink">Historique visible</p>
          <p className="text-[11px] text-muted">Les nouveaux membres voient les anciens messages.</p>
        </div>
        <Toggle
          checked={draft.historyVisible}
          onChange={(next) => update("historyVisible", next)}
          label="Historique visible"
        />
      </div>
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted">Qui peut écrire</span>
        <Segmented<WriteMode>
          ariaLabel="Qui peut écrire"
          value={draft.writeMode}
          onChange={(next) => update("writeMode", next)}
          options={[
            { value: "everyone", label: "Tous les membres" },
            { value: "owner", label: "Chef uniquement" },
          ]}
        />
      </div>
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted">Qui peut partager le lien d’invitation</span>
        <Segmented<InviteMode>
          ariaLabel="Qui peut inviter"
          value={draft.inviteMode}
          onChange={(next) => update("inviteMode", next)}
          options={[
            { value: "everyone", label: "Tous les membres" },
            { value: "owner", label: "Chef uniquement" },
          ]}
        />
      </div>
    </section>
  );
}
