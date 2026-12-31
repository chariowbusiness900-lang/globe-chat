import { FileText } from "lucide-react";
import type { ReactNode } from "react";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-base font-semibold tracking-tight text-title">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-soft-ink">
        <FileText className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-title sm:text-3xl">
        Conditions d’utilisation
      </h1>
      <p className="mt-2 text-sm text-muted">Dernière mise à jour : décembre 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        Globe Chat est fourni tel quel, sans garantie. En utilisant l’application, tu acceptes les règles
        ci-dessous, écrites pour un modèle simple : une interface, des groupes autonomes.
      </p>

      <Section title="Ce qu’est Globe Chat">
        <p>
          Une interface de chat de groupe multilingue. ASSVA Code fournit l’interface ; le chef du groupe
          fournit la base de données (son propre Supabase) ; chaque membre fournit sa clé de traduction
          (Google AI Studio) s’il en veut une.
        </p>
      </Section>

      <Section title="Pseudo non vérifié">
        <p>
          Aucune identité n’est vérifiée. N’importe qui peut écrire n’importe quel pseudo, ou rester masqué.
          Ne considère jamais qu’un message provient avec certitude de la personne qui semble l’avoir écrit.
        </p>
      </Section>

      <Section title="Le lien est l’accès">
        <p>
          Un lien d’invitation complet (avec #cfg=…) donne accès au groupe à toute personne qui le détient,
          comme un lien de document partagé. Le chef du groupe peut régénérer ce lien à tout moment : l’ancien
          lien devient alors invalide.
        </p>
      </Section>

      <Section title="Responsabilités">
        <p>
          Le chef du groupe est responsable de sa base Supabase, de sa configuration et de la conservation des
          messages. Chaque membre est responsable des contenus qu’il publie et de l’usage de sa propre clé
          Google AI Studio, y compris du quota associé.
        </p>
      </Section>

      <Section title="Comportements interdits">
        <p>
          Sont interdits notamment : les contenus illégaux ou dangereux, le harcèlement, le spam, l’extraction
          abusive des données d’un groupe, les tentatives d’accès à d’autres groupes ou d’altération des
          traductions en cache, le contournement des limites anti-spam et toute utilisation visant à nuire au
          service ou aux personnes.
        </p>
      </Section>

      <Section title="Traduction non garantie">
        <p>
          Les traductions sont produites automatiquement par un modèle de langage. Elles peuvent contenir des
          erreurs, des contresens ou des approximations. Globe Chat n’est pas un service de traduction
          officiel : ne t’y fie pas pour des contenus juridiques, médicaux, financiers ou critiques.
        </p>
      </Section>

      <Section title="Suppression">
        <p>
          Tu peux supprimer tes propres messages à tout moment. Le chef du groupe peut supprimer n’importe
          quel message et retirer n’importe quel membre. Quitter le groupe efface tes données locales ; tes
          anciens messages restent, sauf suppression par le chef.
        </p>
      </Section>

      <Section title="Disponibilité et évolution">
        <p>
          Le service peut être interrompu, modifié ou retiré sans préavis. Si le projet Supabase du chef est
          en pause — cas fréquent en offre gratuite — le groupe reste inaccessible jusqu’à ce que le chef le
          réveille dans son tableau de bord. Globe Chat ne bascule jamais sur une autre base.
        </p>
      </Section>
    </article>
  );
}
