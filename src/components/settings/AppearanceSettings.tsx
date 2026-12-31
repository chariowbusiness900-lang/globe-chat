import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Toggle } from "@/components/ui/Toggle";
import { useSettingsStore } from "@/stores/useSettingsStore";
import type { BubbleDensity, TextSize, ThemePreference } from "@/types/settings";

const APPEARANCE_KEYS = [
  "theme",
  "textSize",
  "density",
  "showTimestamps",
  "showLanguageBadges",
  "showAvatars",
] as const;

export function AppearanceSettings() {
  const theme = useSettingsStore((s) => s.theme);
  const textSize = useSettingsStore((s) => s.textSize);
  const density = useSettingsStore((s) => s.density);
  const showTimestamps = useSettingsStore((s) => s.showTimestamps);
  const showLanguageBadges = useSettingsStore((s) => s.showLanguageBadges);
  const showAvatars = useSettingsStore((s) => s.showAvatars);
  const set = useSettingsStore((s) => s.set);
  const resetSection = useSettingsStore((s) => s.resetSection);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Thème</h3>
        <Segmented<ThemePreference>
          ariaLabel="Thème"
          value={theme}
          onChange={(value) => set("theme", value)}
          options={[
            { value: "light", label: "Clair", icon: <Sun className="h-3.5 w-3.5" /> },
            { value: "dark", label: "Sombre", icon: <Moon className="h-3.5 w-3.5" /> },
            { value: "system", label: "Système", icon: <Monitor className="h-3.5 w-3.5" /> },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Taille du texte</h3>
        <Segmented<TextSize>
          ariaLabel="Taille du texte"
          value={textSize}
          onChange={(value) => set("textSize", value)}
          options={[
            { value: "sm", label: "Petit" },
            { value: "md", label: "Moyen" },
            { value: "lg", label: "Grand" },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Densité des bulles</h3>
        <Segmented<BubbleDensity>
          ariaLabel="Densité des bulles"
          value={density}
          onChange={(value) => set("density", value)}
          options={[
            { value: "comfortable", label: "Confortable" },
            { value: "compact", label: "Compacte" },
          ]}
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-ink">Détails affichés</h3>
        {[
          {
            label: "Horodatages",
            value: showTimestamps,
            onChange: (next: boolean) => set("showTimestamps", next),
          },
          {
            label: "Badges de langue des membres",
            value: showLanguageBadges,
            onChange: (next: boolean) => set("showLanguageBadges", next),
          },
          { label: "Avatars", value: showAvatars, onChange: (next: boolean) => set("showAvatars", next) },
        ].map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2.5"
          >
            <span className="text-sm text-ink">{row.label}</span>
            <Toggle checked={row.value} onChange={row.onChange} label={row.label} />
          </div>
        ))}
      </section>

      <Button variant="ghost" size="sm" onClick={() => resetSection([...APPEARANCE_KEYS])}>
        <RotateCcw className="h-3.5 w-3.5" />
        Réinitialiser l’apparence
      </Button>
    </div>
  );
}
