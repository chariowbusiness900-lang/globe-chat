import {
  Crown,
  Database,
  Languages,
  KeyRound,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const HOW_IT_WORKS = [
  {
    icon: Database,
    title: "Crée ton groupe",
    text: "Un nom, ta langue, un bouton « Connecter Supabase ». Globe Chat installe ses tables dans ta base, puis oublie l’accès à ton compte.",
  },
  {
    icon: Crown,
    title: "Partage le lien",
    text: "Le lien contient tout ce qu’il faut pour entrer : aucun annuaire chez ASSVA Code. Toute personne avec ce lien peut entrer, régénère-le pour révoquer l’accès.",
  },
  {
    icon: Languages,
    title: "Chacun écrit sa langue",
    text: "Le message est traduit une seule fois pour les langues du groupe, puis mis en cache dans ta base. Les autres lisent gratuitement, sans clé.",
  },
];

const FEATURES = [
  {
    icon: Languages,
    title: "Langue libre, variantes comprises",
    text: "Liste mondiale cherchable et champ libre : « Français », « English US », « Español de México », « Português BR ». Aucune langue imposée, aucune mise en avant.",
  },
  {
    icon: Sparkles,
    title: "Traduction maîtrisée",
    text: "Original seul, traduction seule ou les deux. Style formel, neutre ou familier, instructions libres. Ton style reste à toi : le cache du groupe n’est jamais modifié.",
  },
  {
    icon: KeyRound,
    title: "Ta clé à toi",
    text: "Chacun met sa clé Google AI Studio, stockée sur son appareil uniquement. Elle part directement du navigateur vers Google, jamais vers nous, jamais dans une URL.",
  },
  {
    icon: Database,
    title: "Ta base à toi",
    text: "Le chef du groupe branche son Supabase en un clic : tables, RLS, anti-spam et temps réel sont installés automatiquement. Les membres ne voient jamais Supabase.",
  },
  {
    icon: Users,
    title: "Sans compte",
    text: "Identité locale, pseudo libre ou masqué, aucun mot de passe. Assumé : les pseudos ne sont pas vérifiés, et le lien fait office de clé d’entrée.",
  },
  {
    icon: SlidersHorizontal,
    title: "Tout réglable",
    text: "Thème clair, sombre ou système, taille du texte, densité des bulles, horodatages, badges de langue, avatars. Tout se change, tout se réinitialise.",
  },
];

const NOT_DOING = [
  "Pas de serveur central : les messages ne passent jamais par ASSVA Code.",
  "Pas de clé IA fournie : chacune et chacun apporte la sienne, ou lit le cache.",
  "Pas de traqueur, pas de publicité, pas de revente de données.",
  "Pas d’annuaire : le lien est la seule porte d’entrée dans un groupe.",
];

const SECTION_LABEL = "text-xs font-semibold uppercase tracking-[0.14em] text-primary";

export function HowItWorksSection() {
  return (
    <section className="border-y border-line/60 bg-card/50">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
        <p className={SECTION_LABEL}>Comment ça marche</p>
        <h2 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-title sm:text-3xl">
          Trois étapes, aucun compte, aucune langue imposée
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((step, index) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-soft-ink">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-title">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturesSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
      <p className={SECTION_LABEL}>Philosophie</p>
      <h2 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-title sm:text-3xl">
        Tout est optionnel, tout est personnalisable
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        Le défaut marche immédiatement, et tout peut être changé, désactivé ou remplacé : compte, langue,
        traduction, clé, base, apparence, règles du groupe.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <Card key={feature.title} className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-soft-ink">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-title">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.text}</p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function ClosingSection({ onCreate, onDemo }: { onCreate: () => void; onDemo: () => void }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <Card className="grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
        <div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-soft-ink">
            <ShieldCheck className="h-[18px] w-[18px]" />
          </span>
          <h2 className="mt-4 text-xl font-semibold tracking-tight text-title sm:text-2xl">
            Ce que Globe Chat ne fait pas
          </h2>
          <ul className="mt-4 space-y-2.5">
            {NOT_DOING.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-soft text-soft-ink">
                  <X className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-bg p-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-title">Prêt à ouvrir ton groupe ?</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Le chef du groupe branche sa propre base Supabase en un clic. Chaque membre apporte sa clé
              Google AI Studio s’il veut traduire du nouveau contenu. ASSVA Code ne fournit ni clé, ni base,
              et ne garde rien.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={onCreate}>
              <Plus className="h-4 w-4" />
              Créer un groupe
            </Button>
            <Button variant="secondary" onClick={onDemo}>
              Ouvrir la démo
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}
