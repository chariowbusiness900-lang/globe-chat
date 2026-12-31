import { Globe, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { PausedProjectError } from "@/components/common/PausedProjectError";
import { InviteLink } from "@/components/group/InviteLink";
import { JoinGroupForm } from "@/components/group/JoinGroupForm";
import { MemberList } from "@/components/group/MemberList";
import { KeyGuide } from "@/components/settings/KeyGuide";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { parseInviteHash } from "@/lib/inviteLink";
import { useGroupStore } from "@/stores/useGroupStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useUIStore } from "@/stores/useUIStore";
import type { InviteConfig } from "@/types/api";

function NoticeCard({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-16">
      <Card className="w-full p-6 text-center sm:p-8">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-soft-ink">
          <Globe className="h-5 w-5" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-title">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex justify-center gap-2">{children}</div>
      </Card>
    </div>
  );
}

export function GroupPage() {
  const { slug: slugParam } = useParams();
  const location = useLocation();
  const slug = slugParam ?? "";

  const status = useGroupStore((s) => s.status);
  const error = useGroupStore((s) => s.error);
  const group = useGroupStore((s) => s.group);
  const config = useGroupStore((s) => s.config);
  const backend = useGroupStore((s) => s.backend);
  const storeSlug = useGroupStore((s) => s.slug);
  const session = useSessionStore((s) => s.sessions[slug]);

  const inviteOpen = useUIStore((s) => s.inviteOpen);
  const setInviteOpen = useUIStore((s) => s.setInviteOpen);

  const [incomplete, setIncomplete] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const fromHash = parseInviteHash(location.hash);
    const stored = useSessionStore.getState().sessions[slug];
    const resolved: InviteConfig | null = fromHash ?? stored?.config ?? null;
    if (!slug || !resolved) {
      useGroupStore.getState().close();
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    if (fromHash && stored && JSON.stringify(fromHash) !== JSON.stringify(stored.config)) {
      useSessionStore.getState().updateSession(slug, { config: fromHash });
    }
    const memberId = stored?.memberId ?? null;
    const state = useGroupStore.getState();
    if (state.slug !== slug || state.status === "idle") {
      void state.openGroup({ slug, config: resolved, memberId });
    } else if (state.memberId !== memberId) {
      state.backend?.setMemberId(memberId);
    }
  }, [slug, location.hash]);

  useEffect(() => {
    return () => {
      useGroupStore.getState().close();
    };
  }, []);

  if (incomplete) {
    return (
      <NoticeCard
        title="Lien incomplet ou incompris"
        body="Ce lien ne contient pas la configuration du groupe. Demande à la personne qui t’a invité le lien complet, celui qui se termine par #cfg=…"
      >
        <Link to="/">
          <Button variant="secondary">Retour à l’accueil</Button>
        </Link>
      </NoticeCard>
    );
  }

  if (status === "loading" || status === "idle") {
    return (
      <div className="flex justify-center py-24 text-muted">
        <Loader2 className="h-5 w-5 animate-gc-spin" />
      </div>
    );
  }

  if (status === "unreachable") {
    return (
      <PausedProjectError
        projectRef={backend?.projectRef() ?? null}
        retrying={retrying}
        onRetry={() => {
          setRetrying(true);
          void useGroupStore
            .getState()
            .retry()
            .finally(() => setRetrying(false));
        }}
      />
    );
  }

  if (status === "notfound") {
    return (
      <NoticeCard
        title="Groupe introuvable"
        body="Ce lien n’est plus valide : le chef du groupe a peut-être régénéré le lien d’invitation. Demande-lui le nouveau lien."
      >
        <Link to="/">
          <Button variant="secondary">Retour à l’accueil</Button>
        </Link>
      </NoticeCard>
    );
  }

  if (status === "error" || !group || !config) {
    return (
      <NoticeCard
        title="La base du chef n’a pas répondu"
        body={error ?? "Une erreur est survenue en lisant le groupe. Réessaie dans un instant."}
      >
        <Button
          onClick={() => {
            setRetrying(true);
            void useGroupStore
              .getState()
              .retry()
              .finally(() => setRetrying(false));
          }}
          disabled={retrying}
        >
          <RefreshCw className={retrying ? "h-4 w-4 animate-gc-spin" : "h-4 w-4"} />
          Réessayer
        </Button>
      </NoticeCard>
    );
  }

  if (!session) {
    return (
      <JoinGroupForm
        group={group}
        slug={slug}
        config={config}
        onJoined={() => void useGroupStore.getState().refreshMembers()}
      />
    );
  }

  return (
    <>
      <ChatWindow />
      <SettingsPanel />
      <MemberList />
      <KeyGuide />
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Inviter dans le groupe">
        <InviteLink slug={storeSlug ?? slug} config={config} canRegenerate={Boolean(session.isOwner)} />
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Le lien est la clé du groupe : rien n’est enregistré chez ASSVA Code. La configuration publique du
          groupe (URL et clé anon de la base du chef) est encodée dans le lien.
        </p>
      </Modal>
      {/* Toujours au-dessus des autres dialogues : suppression, régénération, sortie. */}
      <ConfirmDialog />
    </>
  );
}
