import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { LIMITS } from "@/lib/constants";
import { useSettingsStore } from "@/stores/useSettingsStore";
import type { TranslationDisplay, TranslationStyle } from "@/types/settings";

export function TranslationSettings() {
  const display = useSettingsStore((s) => s.translationDisplay);
  const style = useSettingsStore((s) => s.translationStyle);
  const customInstructions = useSettingsStore((s) => s.customInstructions);
  const set = useSettingsStore((s) => s.set);
  const resetSection = useSettingsStore((s) => s.resetSection);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Ce que j’affiche</h3>
        <Segmented<TranslationDisplay>
          ariaLabel="Affichage de la traduction"
          value={display}
          onChange={(value) => set("translationDisplay", value)}
          options={[
            { value: "translated", label: "Traduction seule" },
            { value: "original", label: "Original seul" },
            { value: "both", label: "Les deux" },
          ]}
        />
        <p className="text-[11px] leading-relaxed text-muted">
          Le bouton œil sur chaque bulle bascule entre l’original et la traduction, sans rien changer ici.
        </p>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Mon style de traduction</h3>
        <Segmented<TranslationStyle>
          ariaLabel="Style de traduction"
          value={style}
          onChange={(value) => set("translationStyle", value)}
          options={[
            { value: "neutral", label: "Neutre" },
            { value: "formal", label: "Formel" },
            { value: "casual", label: "Familier" },
          ]}
        />
        <p className="text-[11px] leading-relaxed text-muted">
          S’applique à toi seulement : ton style retraduit localement avec ta clé et n’écrase jamais le cache
          standard du groupe.
        </p>
      </section>

      <section className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Mes instructions libres</span>
          <textarea
            value={customInstructions}
            onChange={(event) => set("customInstructions", event.target.value)}
            maxLength={LIMITS.maxCustomInstructions}
            rows={3}
            placeholder="Ex. : garde les mots locaux, tutoie-moi, réponses très courtes."
            className="w-full resize-none rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </label>
        <p className="text-[11px] leading-relaxed text-muted">
          Ces instructions sont envoyées à Google avec ta clé, uniquement pour tes retraductions personnelles.{" "}
          {customInstructions.trim().length}/{LIMITS.maxCustomInstructions}
        </p>
      </section>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => resetSection(["translationDisplay", "translationStyle", "customInstructions"])}
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Réinitialiser la traduction
      </Button>
    </div>
  );
}
