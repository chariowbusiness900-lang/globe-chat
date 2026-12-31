import { Languages, Loader2, Send } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { messageForAppError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/common/ErrorBanner";

export function PromptInput({
  maxLength,
  disabled,
  disabledReason,
  languageLabel,
  onSend,
}: {
  maxLength: number;
  disabled?: boolean;
  disabledReason?: string;
  languageLabel: string;
  onSend: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [text]);

  const trimmed = text.trim();
  const tooLong = text.length > maxLength;
  const showCounter = text.length > maxLength * 0.8;
  const blocked = disabled || sending;

  const submit = async () => {
    if (!trimmed || tooLong || blocked) return;
    setSending(true);
    setError(null);
    try {
      await onSend(trimmed);
      setText("");
      textareaRef.current?.focus();
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border-t border-line/70 bg-bg/90 px-4 pb-4 pt-3 backdrop-blur sm:px-6">
      {error ? (
        <div className="mb-2">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      ) : null}
      <div className="flex items-end gap-2 rounded-2xl border border-line bg-card p-2 shadow-sm focus-within:border-primary/60">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          disabled={blocked}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder={disabledReason ?? "Écris ton message, dans ta langue…"}
          aria-label="Ton message"
          className="max-h-40 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-relaxed text-ink outline-none placeholder:text-muted/70 disabled:opacity-60"
        />
        <Button
          size="icon"
          onClick={() => void submit()}
          disabled={blocked || !trimmed || tooLong}
          aria-label="Envoyer"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-gc-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-muted">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Languages className="h-3 w-3 shrink-0" />
          <span className="truncate">Tu écris en : {languageLabel}</span>
        </span>
        {showCounter ? (
          <span
            className={cn("shrink-0 tabular-nums", tooLong && "font-semibold text-red-600 dark:text-red-400")}
          >
            {text.length}/{maxLength}
          </span>
        ) : null}
      </div>
    </div>
  );
}
