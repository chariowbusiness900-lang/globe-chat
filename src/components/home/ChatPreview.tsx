import { ArrowRight, Check, Globe } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

const LINES = [
  { name: "Ama · Français", text: "Chacun choisit sa langue, sa variante et son style.", caption: null },
  {
    name: "Liam · English",
    text: "Everyone picks their own language, variant and style.",
    caption: "Traduit automatiquement depuis : Français",
  },
  {
    name: "Sofía · Español",
    text: "Cada uno elige su idioma, su variante y su estilo.",
    caption: "Traduit automatiquement depuis : Français",
  },
];

/** Aperçu illustratif du chat : trois langues, un seul message traduit et mis en cache. */
export function ChatPreview() {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white">
          <Globe className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">Café du monde</p>
          <p className="truncate text-[11px] text-muted">3 langues · traductions en cache</p>
        </div>
        <Badge variant="soft">
          <Check className="h-3 w-3" />
          En cache
        </Badge>
      </div>
      <div className="space-y-3 bg-bg/60 px-4 py-4">
        {LINES.map((line) => (
          <div key={line.name} className="flex gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-soft text-[10px] font-semibold text-soft-ink">
              {line.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="px-1 text-[11px] font-medium text-muted">{line.name}</p>
              <div className="mt-1 w-fit rounded-2xl rounded-bl-md border border-line bg-card px-3 py-2 text-[13px] leading-relaxed text-ink">
                {line.text}
              </div>
              {line.caption ? <p className="mt-1 px-1 text-[10px] text-muted">{line.caption}</p> : null}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-card p-1.5 pl-3">
          <span className="flex-1 truncate text-xs text-muted">Écris ton message, dans ta langue…</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Card>
  );
}
