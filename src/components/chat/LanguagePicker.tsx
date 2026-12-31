import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { languageKeyOf, searchLanguages, suggestLanguageFromNavigator } from "@/lib/languages";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

/**
 * Liste mondiale cherchable + champ libre : aucune liste fermée.
 * Exemples : "Français", "English US", "Español de México", "Português BR".
 */
export function LanguagePicker({
  selectedKey,
  onSelect,
  autoFocus,
  compact,
}: {
  selectedKey?: string;
  onSelect: (label: string, key: string) => void;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchLanguages(query, compact ? 30 : 48), [query, compact]);
  const suggestion = useMemo(() => suggestLanguageFromNavigator(), []);
  const trimmed = query.trim();
  const freeKey = trimmed ? languageKeyOf(trimmed) : "";
  const freeAlreadyListed = results.some((r) => r.key === freeKey);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cherche ta langue, ou écris ta variante"
          className="h-11 w-full rounded-xl border border-line bg-card pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          aria-label="Chercher une langue"
        />
      </div>

      {suggestion && !trimmed ? (
        <button
          type="button"
          onClick={() => onSelect(suggestion.label, suggestion.key)}
          className="flex items-center justify-between rounded-xl border border-dashed border-line px-3 py-2 text-left text-sm transition-colors hover:border-primary/50 hover:text-primary"
        >
          <span>
            Suggestion de ton appareil : <span className="font-medium">{suggestion.label}</span>
          </span>
          <Badge variant="muted">Optionnel</Badge>
        </button>
      ) : null}

      {trimmed && !freeAlreadyListed ? (
        <button
          type="button"
          onClick={() => onSelect(trimmed, freeKey)}
          className="flex items-center gap-2 rounded-xl border border-primary/40 bg-soft px-3 py-2 text-left text-sm font-medium text-soft-ink transition-colors hover:border-primary"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">Utiliser « {trimmed} »</span>
          <span className="text-[11px] text-soft-ink/70">variante libre</span>
        </button>
      ) : null}

      <div
        className={cn(
          "scrollbar-thin -mx-1 flex flex-col overflow-y-auto px-1",
          compact ? "max-h-52" : "max-h-64",
        )}
        role="listbox"
        aria-label="Langues"
      >
        {results.map((lang) => {
          const active = lang.key === selectedKey;
          return (
            <button
              key={lang.key}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(lang.label, lang.key)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                active ? "bg-primary text-white" : "text-ink hover:bg-soft",
              )}
            >
              <span className="truncate">{lang.label}</span>
              <span
                className={cn(
                  "shrink-0 text-[11px] font-medium uppercase",
                  active ? "text-white/75" : "text-muted",
                )}
              >
                {lang.code}
              </span>
            </button>
          );
        })}
        {results.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted">
            Aucune langue de la liste ne correspond. Écris librement ta variante ci-dessus.
          </p>
        ) : null}
      </div>
    </div>
  );
}
