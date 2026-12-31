import { Globe, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChatPreview } from "./ChatPreview";

const SAMPLE_LANGUAGES = [
  "Français",
  "English US",
  "Español de México",
  "Deutsch",
  "Português BR",
  "Wolof",
  "日本語",
  "हिन्दी",
];

export function Hero({ onCreate, onDemo }: { onCreate: () => void; onDemo: () => void }) {
  return (
    <section className="hero-glow relative border-b border-line/60">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-20 lg:pt-16">
        <div>
          <Badge variant="soft" className="mb-4">
            <Globe className="h-3 w-3" />
            Chat de groupe multilingue mondial
          </Badge>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-title sm:text-4xl lg:text-[2.75rem]">
            Chacun parle sa langue. Tout le monde se comprend.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Globe Chat est un chat de groupe où chacun écrit dans sa langue et lit dans la sienne. Aucune
            langue imposée, aucune langue mise en avant : chaque personne choisit librement sa langue ou sa
            variante.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="md" onClick={onCreate}>
              <Plus className="h-4 w-4" />
              Créer un groupe
            </Button>
            <a href="#rejoindre">
              <Button variant="secondary" size="md">
                Rejoindre un groupe
              </Button>
            </a>
            <button
              type="button"
              onClick={onDemo}
              className="text-sm font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover"
            >
              Essayer la démo
            </button>
          </div>
          <div className="mt-7 flex flex-wrap gap-1.5">
            {SAMPLE_LANGUAGES.map((label) => (
              <span
                key={label}
                className="rounded-full border border-line bg-card px-2.5 py-1 text-[11px] font-medium text-muted"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
        <div aria-hidden="true">
          <ChatPreview />
        </div>
      </div>
    </section>
  );
}
