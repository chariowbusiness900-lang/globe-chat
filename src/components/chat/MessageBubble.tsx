import { Check, Crown, Eye, EyeOff, Languages, RefreshCw, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { detectedLabel } from "@/lib/translate";
import { memberDisplayName } from "@/types/group";
import { cn, formatClockTime, initials } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import type { ChatMessage } from "@/types/message";
import { BubbleActions } from "./BubbleActions";

const TEXT_SIZES = { sm: "text-[13px]", md: "text-sm", lg: "text-base" } as const;

export function MessageBubble({
  message,
  meId,
  amOwner,
  myLanguageKey,
  onRequestTranslation,
}: {
  message: ChatMessage;
  meId: string | null;
  amOwner: boolean;
  myLanguageKey: string;
  onRequestTranslation: (id: string) => void;
}) {
  const author = useGroupStore((s) => s.members.find((m) => m.id === message.memberId) ?? null);
  const translation = useMessageStore((s) => s.translations[message.id]?.[myLanguageKey]);
  const styledText = useMessageStore((s) => s.styled[message.id]);
  const pending = useMessageStore((s) => Boolean(s.pendingIds[message.id]));

  const textSize = useSettingsStore((s) => s.textSize);
  const density = useSettingsStore((s) => s.density);
  const showTimestamps = useSettingsStore((s) => s.showTimestamps);
  const showLanguageBadges = useSettingsStore((s) => s.showLanguageBadges);
  const showAvatars = useSettingsStore((s) => s.showAvatars);
  const displayMode = useSettingsStore((s) => s.translationDisplay);
  const translationStyle = useSettingsStore((s) => s.translationStyle);
  const customInstructions = useSettingsStore((s) => s.customInstructions);

  const [showOriginal, setShowOriginal] = useState(displayMode === "original");
  useEffect(() => setShowOriginal(displayMode === "original"), [displayMode]);

  const isMine = Boolean(meId && message.memberId === meId);
  const styledActive = translationStyle !== "neutral" || customInstructions.trim().length > 0;
  const styledUsed = Boolean(styledActive && styledText);
  const primary = styledUsed ? styledText : (translation?.translatedText ?? null);
  const sameLang = Boolean(message.detectedLanguage && message.detectedLanguage === myLanguageKey);
  const hasTranslation = Boolean(primary) && !sameLang;
  const authorName = memberDisplayName(author);
  const detected = detectedLabel(message.detectedLanguage);
  const both = displayMode === "both" && hasTranslation;
  const pad = density === "compact" ? "px-3 py-2" : "px-4 py-3";
  const chip = cn(
    "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] leading-4",
    isMine ? "bg-white/15 text-white/90" : "bg-soft text-soft-ink",
  );
  const iconBtn = cn(
    "inline-flex h-6 w-6 items-center justify-center rounded-lg transition-colors",
    isMine ? "text-white/70 hover:bg-white/15 hover:text-white" : "text-muted hover:bg-soft hover:text-ink",
  );

  return (
    <div
      data-message-id={message.id}
      className={cn("group flex w-full gap-2.5", isMine ? "flex-row-reverse" : "flex-row")}
    >
      {!isMine && showAvatars ? (
        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft text-[11px] font-semibold text-soft-ink">
          {author?.displayName ? initials(author.displayName) : <UserRound className="h-4 w-4" />}
        </span>
      ) : null}

      <div
        className={cn(
          "flex min-w-0 max-w-[min(86%,44rem)] flex-col gap-1",
          isMine ? "items-end" : "items-start",
        )}
      >
        {!isMine ? (
          <div className="flex flex-wrap items-center gap-1.5 px-1 text-[12px] leading-4">
            <span className="font-medium text-ink">{authorName}</span>
            {author?.isOwner ? <Crown className="h-3 w-3 text-primary" aria-label="Chef du groupe" /> : null}
            {showLanguageBadges && author ? (
              <span className="rounded-full bg-bg px-1.5 py-0.5 text-[10px] font-medium text-muted">
                {author.languageLabel}
              </span>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "relative w-fit max-w-full rounded-2xl",
            pad,
            TEXT_SIZES[textSize],
            isMine
              ? "rounded-br-md bg-primary text-white"
              : "rounded-bl-md border border-line bg-card text-ink",
          )}
        >
          <div className="space-y-2">
            {both ? (
              <>
                <p className="whitespace-pre-wrap break-words border-l-2 border-current/20 pl-2.5 text-[0.9em] opacity-70">
                  {message.originalText}
                </p>
                <p className="whitespace-pre-wrap break-words">{primary}</p>
              </>
            ) : showOriginal || !hasTranslation ? (
              <p className="whitespace-pre-wrap break-words">{message.originalText}</p>
            ) : (
              <p className="whitespace-pre-wrap break-words">{primary}</p>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {pending ? (
              <span className={chip}>
                <RefreshCw className="h-3 w-3 animate-gc-spin" />
                Traduction en cours
              </span>
            ) : null}
            {!pending && hasTranslation ? (
              <span className={chip}>
                {styledUsed ? (
                  "Ton style"
                ) : (
                  <>
                    <Check className="h-3 w-3" />
                    En cache
                  </>
                )}
              </span>
            ) : null}
            {!pending && !hasTranslation && !sameLang && message.memberId ? (
              <button type="button" className={chip} onClick={() => onRequestTranslation(message.id)}>
                <Languages className="h-3 w-3" />
                Traduire
              </button>
            ) : null}
            {hasTranslation && !both ? (
              <button
                type="button"
                className={iconBtn}
                onClick={() => setShowOriginal((value) => !value)}
                aria-label={showOriginal ? "Voir la traduction" : "Voir l’original"}
                title={showOriginal ? "Voir la traduction" : `Original${detected ? ` (${detected})` : ""}`}
              >
                {showOriginal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            ) : null}
            {showTimestamps ? (
              <span className={cn("text-[11px] leading-4", isMine ? "text-white/70" : "text-muted")}>
                {formatClockTime(message.createdAt)}
              </span>
            ) : null}
            <BubbleActions
              messageId={message.id}
              isMine={isMine}
              amOwner={amOwner}
              hasTranslation={Boolean(translation)}
              iconClass={iconBtn}
            />
          </div>
        </div>

        {hasTranslation && !showOriginal && detected && !sameLang ? (
          <span className="px-1 text-[11px] leading-4 text-muted">
            Traduit automatiquement depuis : {detected}
          </span>
        ) : null}
      </div>
    </div>
  );
}
