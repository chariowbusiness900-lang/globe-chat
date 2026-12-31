import { useCallback, useEffect, useRef } from "react";
import type { RefObject } from "react";
import { dayKey, formatDayLabel } from "@/lib/utils";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/types/message";

/**
 * Liste des messages + détection des messages visibles à l'écran :
 * seuls les visibles déclenchent une traduction (lots de 10), jamais tout l'historique.
 */
export function MessageList({
  messages,
  meId,
  amOwner,
  myLanguageKey,
  scrollRootRef,
  onVisible,
  onRequestTranslation,
}: {
  messages: ChatMessage[];
  meId: string | null;
  amOwner: boolean;
  myLanguageKey: string;
  scrollRootRef: RefObject<HTMLDivElement | null>;
  onVisible: (ids: string[]) => void;
  onRequestTranslation: (id: string) => void;
}) {
  const onVisibleRef = useRef(onVisible);
  onVisibleRef.current = onVisible;
  const frameRef = useRef<number | null>(null);

  const check = useCallback(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const bounds = root.getBoundingClientRect();
    const ids: string[] = [];
    root.querySelectorAll<HTMLElement>("[data-message-id]").forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom >= bounds.top - 100 && rect.top <= bounds.bottom + 100) {
        const id = element.dataset.messageId;
        if (id) ids.push(id);
      }
    });
    if (ids.length > 0) onVisibleRef.current(ids);
  }, [scrollRootRef]);

  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const schedule = () => {
      if (frameRef.current !== null) return;
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null;
        check();
      });
    };
    root.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [scrollRootRef, check]);

  useEffect(() => {
    const timer = window.setTimeout(check, 200);
    return () => window.clearTimeout(timer);
  }, [messages.length, check]);

  let lastDay = "";

  return (
    <div className="flex flex-col gap-4 px-4 py-5 sm:px-6">
      {messages.map((message) => {
        const key = dayKey(message.createdAt);
        const showDay = key !== lastDay;
        lastDay = key;
        return (
          <div key={message.id} className="flex flex-col gap-4">
            {showDay ? (
              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-line" />
                <span className="rounded-full bg-bg px-3 py-1 text-[11px] font-medium text-muted">
                  {formatDayLabel(message.createdAt)}
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>
            ) : null}
            <MessageBubble
              message={message}
              meId={meId}
              amOwner={amOwner}
              myLanguageKey={myLanguageKey}
              onRequestTranslation={onRequestTranslation}
            />
          </div>
        );
      })}
    </div>
  );
}
