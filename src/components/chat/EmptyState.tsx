import { MessageSquare } from "lucide-react";

export function EmptyState({ groupName }: { groupName: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-soft-ink">
        <MessageSquare className="h-5 w-5" />
      </span>
      <h2 className="text-lg font-semibold tracking-tight text-title">Aucun message pour l’instant</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Écris le premier message de « {groupName} », dans ta langue. Chacun le lira dans la sienne.
      </p>
    </div>
  );
}
