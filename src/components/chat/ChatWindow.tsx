import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { useRealtimeMessages } from "@/hooks/useRealtimeMessages";
import { useTranslation } from "@/hooks/useTranslation";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUIStore } from "@/stores/useUIStore";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { ChatHeader } from "./ChatHeader";
import { EmptyState } from "./EmptyState";
import { MessageList } from "./MessageList";
import { PromptInput } from "./PromptInput";

export function ChatWindow() {
  const group = useGroupStore((s) => s.group);
  const slug = useGroupStore((s) => s.slug);
  const memberCount = useGroupStore((s) => s.members.length);
  const backend = useGroupStore((s) => s.backend);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const { sendMessage, ensureVisible, error, clearError } = useTranslation();

  const messages = useMessageStore((s) => s.messages);
  const loading = useMessageStore((s) => s.loading);
  const hasMore = useMessageStore((s) => s.hasMore);
  const loadingOlder = useMessageStore((s) => s.loadingOlder);
  const online = useMessageStore((s) => s.online);
  const openSettings = useUIStore((s) => s.openSettings);
  const setInviteOpen = useUIStore((s) => s.setInviteOpen);
  const setMembersOpen = useUIStore((s) => s.setMembersOpen);

  useRealtimeMessages(Boolean(group && session));

  const apiKey = useSessionStore((s) => s.apiKey);
  const translationStyle = useSettingsStore((s) => s.translationStyle);
  const customInstructions = useSettingsStore((s) => s.customInstructions);

  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const visibleRef = useRef<string[]>([]);

  const handleVisible = useCallback(
    (ids: string[]) => {
      visibleRef.current = ids;
      ensureVisible(ids);
    },
    [ensureVisible],
  );
  const handleRequestTranslation = useCallback((id: string) => ensureVisible([id]), [ensureVisible]);

  // Dès qu'une clé arrive ou que le style change, on retraduit ce qui est déjà à l'écran.
  useEffect(() => {
    ensureVisible(visibleRef.current);
  }, [apiKey, translationStyle, customInstructions, ensureVisible]);

  const lastMessageId = messages[messages.length - 1]?.id;

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !nearBottomRef.current) return;
    root.scrollTop = root.scrollHeight;
  }, [lastMessageId, loading]);

  const handleScroll = () => {
    const root = scrollRef.current;
    if (!root) return;
    nearBottomRef.current = root.scrollHeight - root.scrollTop - root.clientHeight < 140;
  };

  if (!group || !session) return null;

  const isOwner = session.isOwner;
  const canInvite = group.settings.inviteMode === "everyone" || isOwner;
  const readOnly = group.settings.writeMode === "owner" && !isOwner;

  return (
    <div className="flex h-[calc(100dvh-4rem)] w-full flex-col">
      <ChatHeader
        name={group.name}
        description={group.description}
        online={online}
        memberCount={memberCount}
        canInvite={canInvite}
        onInvite={() => setInviteOpen(true)}
        onMembers={() => setMembersOpen(true)}
        onSettings={() => openSettings("profile")}
      />

      <div className="mx-auto w-full max-w-4xl px-4 pt-3 empty:hidden sm:px-6">
        {!online ? (
          <ErrorBanner
            tone="info"
            message="Hors ligne — Globe Chat se reconnecte automatiquement dès que le réseau revient."
          />
        ) : null}
        {error ? (
          <div className="mt-2">
            <ErrorBanner
              message={error.message}
              actionLabel={error.action === "change_key" ? "Changer de clé" : undefined}
              onAction={
                error.action === "change_key"
                  ? () => {
                      clearError();
                      openSettings("key");
                    }
                  : undefined
              }
              onDismiss={clearError}
            />
          </div>
        ) : null}
      </div>

      <div ref={scrollRef} onScroll={handleScroll} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl">
          {hasMore ? (
            <div className="flex justify-center pt-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={loadingOlder}
                onClick={() => backend && void useMessageStore.getState().loadOlder(backend, group.id)}
              >
                {loadingOlder ? <Loader2 className="h-3.5 w-3.5 animate-gc-spin" /> : null}
                Charger les messages plus anciens
              </Button>
            </div>
          ) : null}
          {loading ? (
            <div className="flex justify-center py-16 text-muted">
              <Loader2 className="h-5 w-5 animate-gc-spin" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState groupName={group.name} />
          ) : (
            <MessageList
              messages={messages}
              meId={session.memberId}
              amOwner={isOwner}
              myLanguageKey={session.languageKey}
              scrollRootRef={scrollRef}
              onVisible={handleVisible}
              onRequestTranslation={handleRequestTranslation}
            />
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl">
        <PromptInput
          maxLength={group.settings.maxMessageLength}
          disabled={readOnly || !online}
          disabledReason={
            readOnly
              ? "Seul le chef du groupe peut écrire pour le moment."
              : !online
                ? "Hors ligne : impossible d’envoyer pour le moment."
                : undefined
          }
          languageLabel={session.languageLabel}
          onSend={sendMessage}
        />
      </div>
    </div>
  );
}
