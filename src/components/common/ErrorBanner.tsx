import { CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function ErrorBanner({
  message,
  actionLabel,
  onAction,
  onDismiss,
  tone = "error",
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  tone?: "error" | "info";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "animate-rise flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm",
        tone === "error"
          ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          : "border-line bg-soft text-soft-ink",
      )}
    >
      <CircleAlert className="h-4 w-4 shrink-0" />
      <p className="flex-1 leading-snug">{message}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold underline underline-offset-2 hover:opacity-80"
        >
          {actionLabel}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Masquer le message"
          className="shrink-0 rounded-lg p-1 hover:opacity-70"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
