import { Globe, Loader2, UserRound } from "lucide-react";
import { useState } from "react";
import { LanguagePicker } from "@/components/chat/LanguagePicker";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { LIMITS } from "@/lib/constants";
import { messageForAppError } from "@/lib/errors";
import { randomId } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { useSessionStore } from "@/stores/useSessionStore";
import type { InviteConfig } from "@/types/api";
import type { Group } from "@/types/group";

/** Entrée sans compte : pseudo libre (ou masqué) + langue libre. Rien d'autre. */
export function JoinGroupForm({
  group,
  slug,
  config,
  onJoined,
}: {
  group: Group;
  slug: string;
  config: InviteConfig;
  onJoined: () => void;
}) {
  const backend = useGroupStore((s) => s.backend);
  const [nickname, setNickname] = useState("");
  const [masked, setMasked] = useState(false);
  const [language, setLanguage] = useState<{ label: string; key: string } | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!backend || !language || joining) return;
    setJoining(true);
    setError(null);
    try {
      const memberId = randomId();
      const member = await backend.joinMember({
        id: memberId,
        groupId: group.id,
        displayName: masked ? null : nickname.trim() ? nickname.trim() : null,
        languageLabel: language.label,
        languageKey: language.key,
        isOwner: false,
      });
      backend.setMemberId(member.id);
      useSessionStore.getState().saveSession({
        slug,
        groupName: group.name,
        config,
        memberId: member.id,
        displayName: member.displayName,
        languageLabel: language.label,
        languageKey: language.key,
        isOwner: member.isOwner,
        joinedAt: member.joinedAt,
      });
      onJoined();
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10">
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-soft-ink">
            <Globe className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-title">{group.name}</h1>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {group.description?.trim()
                ? group.description
                : "Chacun parle sa langue. Tout le monde se comprend."}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted">Ton pseudo (optionnel)</span>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                disabled={masked}
                maxLength={LIMITS.maxNicknameLength}
                placeholder="Laisse vide pour rester masqué"
                className="h-11 w-full rounded-xl border border-line bg-card pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none disabled:opacity-50"
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2">
              <span className="text-xs text-muted">Rester masqué dans ce groupe</span>
              <Toggle
                checked={masked}
                onChange={(next) => {
                  setMasked(next);
                  if (next) setNickname("");
                }}
                label="Rester masqué"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted">Ta langue</span>
            {language ? (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-primary/30 bg-soft px-3 py-2 text-sm">
                <span className="font-medium text-soft-ink">{language.label}</span>
                <button
                  type="button"
                  onClick={() => setLanguage(null)}
                  className="text-xs font-medium text-soft-ink underline underline-offset-2"
                >
                  Changer
                </button>
              </div>
            ) : null}
            <LanguagePicker
              selectedKey={language?.key}
              onSelect={(label, key) => setLanguage({ label, key })}
              compact
            />
          </div>

          {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

          <Button className="w-full" onClick={() => void submit()} disabled={!language || joining}>
            {joining ? <Loader2 className="h-4 w-4 animate-gc-spin" /> : null}
            Entrer dans le groupe
          </Button>

          <p className="text-[11px] leading-relaxed text-muted">
            Pas de compte, pas de mot de passe : ton identité reste sur cet appareil. Le lien est la clé du
            groupe, les pseudos ne sont pas vérifiés.
          </p>
        </div>
      </Card>
    </div>
  );
}
