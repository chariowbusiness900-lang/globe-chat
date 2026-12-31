import { Crown, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { messageForAppError } from "@/lib/errors";
import { initials, relativeTime } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useUIStore } from "@/stores/useUIStore";
import { memberDisplayName } from "@/types/group";

export function MemberList() {
  const open = useUIStore((s) => s.membersOpen);
  const setOpen = useUIStore((s) => s.setMembersOpen);
  const requestConfirm = useUIStore((s) => s.requestConfirm);
  const members = useGroupStore((s) => s.members);
  const slug = useGroupStore((s) => s.slug);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const [error, setError] = useState<string | null>(null);

  const amOwner = Boolean(session?.isOwner);
  const sorted = [...members].sort((a, b) => Number(b.isOwner) - Number(a.isOwner));

  const remove = (memberId: string, name: string) => {
    requestConfirm({
      title: `Retirer ${name} ?`,
      body: "Ses messages resteront visibles dans le groupe. Cette personne devra rouvrir le lien pour revenir.",
      confirmLabel: "Retirer du groupe",
      danger: true,
      onConfirm: async () => {
        try {
          await useGroupStore.getState().removeMember(memberId);
        } catch (caught) {
          setError(messageForAppError(caught));
        }
      },
    });
  };

  return (
    <Modal open={open} onClose={() => setOpen(false)} title={`Membres (${members.length})`}>
      <div className="space-y-3">
        {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
        <ul className="divide-y divide-line">
          {sorted.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-[11px] font-semibold text-soft-ink">
                {member.displayName ? initials(member.displayName) : <UserRound className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-ink">{memberDisplayName(member)}</span>
                  {member.isOwner ? (
                    <Crown className="h-3 w-3 text-primary" aria-label="Chef du groupe" />
                  ) : null}
                  {member.id === session?.memberId ? <Badge variant="muted">Toi</Badge> : null}
                </div>
                <p className="truncate text-xs text-muted">
                  {member.languageLabel} · vu {relativeTime(member.lastSeenAt)}
                </p>
              </div>
              {amOwner && member.id !== session?.memberId ? (
                <button
                  type="button"
                  onClick={() => remove(member.id, memberDisplayName(member))}
                  aria-label={`Retirer ${memberDisplayName(member)}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="text-[11px] leading-relaxed text-muted">
          Les pseudos ne sont pas vérifiés : l’identité de chaque membre est locale à son appareil.
        </p>
      </div>
    </Modal>
  );
}
