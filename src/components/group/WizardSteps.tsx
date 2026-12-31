import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEP_LABELS = ["Ton groupe", "Ta base", "Ton lien"];

export function WizardSteps({ current }: { current: number }) {
  return (
    <ol className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
      {STEP_LABELS.map((label, index) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={cn(
              "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-semibold",
              index < current
                ? "bg-primary text-white"
                : index === current
                  ? "bg-soft text-soft-ink"
                  : "bg-bg text-muted",
            )}
          >
            {index < current ? <Check className="h-2.5 w-2.5" /> : index + 1}
          </span>
          <span className={index === current ? "font-medium text-ink" : undefined}>{label}</span>
          {index < STEP_LABELS.length - 1 ? <span className="text-line">/</span> : null}
        </li>
      ))}
    </ol>
  );
}
