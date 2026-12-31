import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "soft" | "muted" | "outline";

export function Badge({
  children,
  variant = "soft",
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    soft: "bg-soft text-soft-ink",
    muted: "bg-bg text-muted",
    outline: "border border-line text-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4",
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
