import { ChevronRight, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card, CardText, CardTitle } from "@/components/ui/Card";
import { encodeInviteConfig, parseInviteHash } from "@/lib/inviteLink";
import { useSessionStore } from "@/stores/useSessionStore";

function extractInviteLink(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = raw.startsWith("http") || raw.startsWith("/") ? new URL(raw, window.location.origin) : null;
    if (url) {
      const match = url.pathname.match(/^\/g\/([a-z0-9]+)$/i);
      if (match?.[1] && parseInviteHash(url.hash)) return `/g/${match[1]}${url.hash}`;
    }
  } catch {
    /* pas une URL : ignoré */
  }
  const inline = raw.match(/^\/g\/([a-z0-9]+)(#cfg=[A-Za-z0-9_-]+)$/i);
  if (inline?.[1] && inline[2] && parseInviteHash(inline[2])) return `/g/${inline[1]}${inline[2]}`;
  return null;
}

/** Rejoindre par lien + groupes récents + accès direct à la démo. */
export function JoinAndDemo({ onDemo }: { onDemo: () => void }) {
  const navigate = useNavigate();
  const [joinInput, setJoinInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const sessions = useSessionStore((s) => s.sessions);
  const recent = Object.values(sessions)
    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
    .slice(0, 4);

  const join = () => {
    const target = extractInviteLink(joinInput);
    if (!target) {
      setJoinError("Colle un lien d’invitation complet (celui qui se termine par #cfg=…).");
      return;
    }
    setJoinError(null);
    navigate(target);
  };

  return (
    <section id="rejoindre" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <CardTitle>Rejoindre avec un lien</CardTitle>
          <CardText className="mt-1.5">
            Colle le lien d’invitation que tu as reçu. Tu choisiras ton pseudo (ou resteras masqué) et ta
            langue, rien de plus.
          </CardText>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={joinInput}
              onChange={(event) => setJoinInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") join();
              }}
              placeholder="https://…/g/…#cfg=…"
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none"
              aria-label="Lien d’invitation"
            />
            <Button onClick={join}>Ouvrir le lien</Button>
          </div>
          {joinError ? <p className="mt-2 text-xs text-red-600 dark:text-red-400">{joinError}</p> : null}
          {recent.length > 0 ? (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2 text-xs font-medium text-muted">Reprendre un groupe</p>
              <ul className="space-y-1">
                {recent.map((session) => (
                  <li key={session.slug}>
                    <button
                      type="button"
                      onClick={() => navigate(`/g/${session.slug}#cfg=${encodeInviteConfig(session.config)}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors hover:bg-soft"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{session.groupName}</span>
                        <span className="block truncate text-[11px] text-muted">
                          {session.languageLabel} · {session.isOwner ? "chef du groupe" : "membre"}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <Card className="flex flex-col justify-between gap-4 p-6">
          <div>
            <CardTitle>Voir la démo, sans rien installer</CardTitle>
            <CardText className="mt-1.5">
              Un groupe de démonstration à trois langues, avec les traductions déjà en cache dans la base.
              Sans clé, tu lis tout ; avec ta clé, tu peux écrire et traduire du nouveau contenu. Cette démo
              vit uniquement dans ton navigateur.
            </CardText>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={onDemo} variant="secondary">
              <MessageSquare className="h-4 w-4" />
              Ouvrir la démo
            </Button>
            <span className="text-[11px] text-muted">Français, English, Español</span>
          </div>
        </Card>
      </div>
    </section>
  );
}
