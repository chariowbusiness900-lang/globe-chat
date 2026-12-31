import { Check, Globe, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { createBackend } from "@/lib/createBackend";
import { messageForAppError } from "@/lib/errors";
import { encodeInviteConfig, generateSlug } from "@/lib/inviteLink";
import { randomId } from "@/lib/utils";
import { useSessionStore } from "@/stores/useSessionStore";
import type { InviteConfig } from "@/types/api";
import { DEFAULT_GROUP_SETTINGS } from "@/types/settings";
import { ConnectSupabase } from "./ConnectSupabase";
import { InviteLink } from "./InviteLink";
import { WizardIdentityStep, type IdentityDraft } from "./WizardIdentityStep";
import { WizardSteps } from "./WizardSteps";

const EMPTY_DRAFT: IdentityDraft = { name: "", description: "", nickname: "", language: null };
type Step = "identity" | "connect" | "done";

export function CreateGroupWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("identity");
  const [slug, setSlug] = useState<string>(() => generateSlug());
  const [draft, setDraft] = useState<IdentityDraft>(EMPTY_DRAFT);
  const [config, setConfig] = useState<InviteConfig | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep("identity");
    setSlug(generateSlug());
    setDraft(EMPTY_DRAFT);
    setConfig(null);
    setError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const stepIndex = step === "identity" ? 0 : step === "connect" ? 1 : 2;
  const ready = Boolean(draft.name.trim() && draft.language);

  const handleReady = async (incoming: InviteConfig) => {
    if (!draft.language || !draft.name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const backend = createBackend(incoming, slug, null);
      const group = await backend.createGroup({
        slug,
        name: draft.name.trim(),
        description: draft.description.trim() ? draft.description.trim() : null,
        settings: { ...DEFAULT_GROUP_SETTINGS },
      });
      const memberId = randomId();
      const member = await backend.joinMember({
        id: memberId,
        groupId: group.id,
        displayName: draft.nickname.trim() ? draft.nickname.trim() : null,
        languageLabel: draft.language.label,
        languageKey: draft.language.key,
        isOwner: true,
      });
      backend.setMemberId(member.id);
      useSessionStore.getState().saveSession({
        slug,
        groupName: group.name,
        config: incoming,
        memberId: member.id,
        displayName: member.displayName,
        languageLabel: draft.language.label,
        languageKey: draft.language.key,
        isOwner: true,
        joinedAt: member.joinedAt,
      });
      setConfig(incoming);
      setStep("done");
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setCreating(false);
    }
  };

  const openGroup = () => {
    if (!config) return;
    onClose();
    navigate(`/g/${slug}#cfg=${encodeInviteConfig(config)}`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-overlay p-4 sm:p-8">
      <div className="animate-rise mx-auto w-full max-w-2xl rounded-2xl border border-line bg-card shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-title">Créer un groupe</h2>
            <WizardSteps current={stepIndex} />
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fermer">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="px-5 py-6 sm:px-8">
          {step === "identity" ? (
            <div className="space-y-4">
              <WizardIdentityStep draft={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button onClick={() => setStep("connect")} disabled={!ready}>
                  Continuer
                </Button>
              </div>
            </div>
          ) : null}

          {step === "connect" ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-soft text-soft-ink">
                  <Globe className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{draft.name.trim()}</p>
                  <p className="truncate text-xs text-muted">
                    {draft.language?.label} · {draft.description.trim() || "Sans description"}
                  </p>
                </div>
              </div>

              {creating ? (
                <div className="flex items-center gap-3 rounded-xl border border-line bg-bg px-4 py-4 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-gc-spin text-primary" />
                  Création du groupe dans ta base…
                </div>
              ) : (
                <ConnectSupabase slug={slug} onReady={(cfg) => void handleReady(cfg)} />
              )}

              {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

              <Button variant="ghost" onClick={() => setStep("identity")} disabled={creating}>
                Retour
              </Button>
            </div>
          ) : null}

          {step === "done" && config ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Check className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-title">Ton groupe est prêt</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    Envoie ce lien à tes proches : ils ouvrent le lien, choisissent leur langue, et lisent
                    immédiatement. Aucun compte, aucune clé pour lire.
                  </p>
                </div>
              </div>
              <InviteLink slug={slug} config={config} />
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Button className="flex-1" onClick={openGroup}>
                  Ouvrir mon groupe
                </Button>
                <Button variant="secondary" className="flex-1" onClick={onClose}>
                  Fermer
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
