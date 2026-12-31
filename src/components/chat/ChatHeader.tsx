import { Link2, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export function ChatHeader({
  name,
  description,
  online,
  memberCount,
  canInvite,
  onInvite,
  onMembers,
  onSettings,
}: {
  name: string;
  description: string | null;
  online: boolean;
  memberCount: number;
  canInvite: boolean;
  onInvite: () => void;
  onMembers: () => void;
  onSettings: () => void;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-line/70 bg-bg px-4 py-3 sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-base font-semibold tracking-tight text-title">{name}</h1>
          <span
            className={cn("h-2 w-2 shrink-0 rounded-full", online ? "bg-emerald-500" : "bg-amber-500")}
            title={online ? "En ligne" : "Hors ligne"}
          />
        </div>
        <p className="truncate text-xs text-muted">
          {description?.trim() ? description : "Chacun parle sa langue, tout le monde se comprend."}
        </p>
      </div>
      {canInvite ? (
        <Button
          variant="secondary"
          size="icon"
          onClick={onInvite}
          aria-label="Lien d’invitation"
          title="Lien d’invitation"
        >
          <Link2 className="h-4 w-4" />
        </Button>
      ) : null}
      <Button variant="secondary" size="icon" onClick={onMembers} aria-label="Membres" title="Membres">
        <span className="relative">
          <Users className="h-4 w-4" />
          {memberCount > 0 ? (
            <span className="absolute -right-2.5 -top-2 rounded-full bg-soft px-1 text-[9px] font-semibold leading-4 text-soft-ink">
              {memberCount}
            </span>
          ) : null}
        </span>
      </Button>
      <Button variant="secondary" size="icon" onClick={onSettings} aria-label="Réglages" title="Réglages">
        <Settings className="h-4 w-4" />
      </Button>
    </div>
  );
}
