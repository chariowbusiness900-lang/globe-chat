import { Scale } from "lucide-react";
import type { ReactNode } from "react";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-sm font-medium text-ink">{label}</dt>
      <dd className="text-sm leading-relaxed text-muted">{children}</dd>
    </div>
  );
}

export function LegalPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-soft-ink">
        <Scale className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-title sm:text-3xl">Mentions légales</h1>
      <p className="mt-2 text-sm text-muted">Dernière mise à jour : décembre 2026</p>

      <dl className="mt-8">
        <Row label="Éditeur">ASSVA Code, éditeur de l’interface Globe Chat.</Row>
        <Row label="Produit">Globe Chat, un projet d’ASSVA Code.</Row>
        <Row label="Hébergement de l’interface">
          Cloudflare (Cloudflare Pages pour l’interface, Cloudflare Pages Functions pour la seule fonction
          d’échange OAuth Supabase).
        </Row>
        <Row label="Hébergement des données des groupes">
          Les messages, membres et traductions sont hébergés par le chef du groupe, sur son propre projet
          Supabase. ASSVA Code n’héberge aucune donnée de message.
        </Row>
        <Row label="Services tiers">
          Google Gemini / Google AI Studio : traduction, avec la clé de la personne qui traduit. Supabase :
          base de données choisie par le chef du groupe, et autorisation OAuth utilisée uniquement pour
          installer les tables, jeton immédiatement jeté.
        </Row>
        <Row label="Marques">
          Globe Chat n’est pas affilié à Google, Supabase ni WhatsApp. Les noms cités appartiennent à leurs
          propriétaires respectifs.
        </Row>
        <Row label="Contact">
          Aucun formulaire, aucune adresse électronique et aucun numéro ne sont publiés. Les demandes
          relatives à un groupe s’adressent à son chef, dans le groupe.
        </Row>
        <Row label="Données personnelles">
          Voir la politique de confidentialité : aucune collecte par ASSVA Code, clé IA locale à l’appareil,
          aucun traceur.
        </Row>
      </dl>
    </article>
  );
}
