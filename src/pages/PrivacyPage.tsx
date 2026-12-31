import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-base font-semibold tracking-tight text-title">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-soft-ink">
        <ShieldCheck className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-title sm:text-3xl">
        Politique de confidentialité
      </h1>
      <p className="mt-2 text-sm text-muted">Dernière mise à jour : décembre 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        Globe Chat est conçu pour ne pas collecter de données. Ce n’est pas une promesse de communication :
        c’est son architecture. Voici, point par point, où vont les choses.
      </p>

      <Section title="Où vivent les messages, les membres et les traductions">
        <p>
          Dans la base de données du chef du groupe : un projet Supabase que le chef branche lui-même. ASSVA
          Code n’exploite aucun serveur de messages, aucun annuaire central, aucune copie de secours.
        </p>
      </Section>

      <Section title="Ta clé Google AI Studio">
        <p>
          Elle est stockée uniquement sur ton appareil, dans le stockage local du navigateur (localStorage «
          globe_chat_api_key »). Elle est envoyée directement de ton navigateur à Google, dans un en-tête de
          requête, jamais dans une URL. Elle n’est jamais transmise à ASSVA Code, ni à la base du groupe, sauf
          si le chef active volontairement le partage de sa propre clé — et dans ce cas, c’est la clé du chef,
          pas la tienne.
        </p>
        <p>Tu peux la supprimer à tout moment depuis les réglages, section « Clé IA ».</p>
      </Section>

      <Section title="La traduction">
        <p>
          Pour traduire un message qui n’est pas encore en cache, le texte du message est envoyé à Google (API
          Gemini) avec la clé de la personne qui traduit. Le résultat est enregistré dans la base du chef du
          groupe pour que les autres membres le lisent gratuitement.
        </p>
      </Section>

      <Section title="Le jeton Supabase du chef">
        <p>
          Lorsque le chef connecte son Supabase, l’autorisation OAuth est traitée par une fonction Cloudflare.
          Le jeton de gestion reste le temps de l’installation des tables, puis il est jeté : rien n’est
          stocké côté serveur. L’accès est révocable à tout moment dans Supabase. Aucune clé service_role
          n’est demandée, récupérée ni stockée.
        </p>
      </Section>

      <Section title="Ton identité">
        <p>
          Aucun compte, aucun mot de passe : un identifiant de membre (member_id) est généré sur ton appareil.
          Ton pseudo est libre et n’est pas vérifié. Ton navigateur conserve localement ta session, tes
          réglages et le consentement à ce bandeau.
        </p>
      </Section>

      <Section title="Traceurs, publicité, statistiques">
        <p>
          Aucun cookie publicitaire, aucun outil de mesure d’audience, aucun pixel tiers, aucune revente de
          données. Les seules ressources externes chargées par l’interface sont la police Inter (Google Fonts)
          et, pendant la traduction, l’API Google Gemini.
        </p>
      </Section>

      <Section title="Export et suppression">
        <p>
          Tu peux exporter tes données depuis ton appareil (JSON ou texte) et supprimer tes propres messages.
          Le chef du groupe peut supprimer n’importe quel message et retirer n’importe quel membre. Quitter le
          groupe efface tes données locales ; tes anciens messages restent dans le groupe, sauf si le chef les
          supprime.
        </p>
      </Section>

      <Section title="Mineurs">
        <p>Globe Chat est destiné aux personnes de 16 ans et plus.</p>
      </Section>

      <Section title="Contact">
        <p>
          Globe Chat ne propose ni formulaire ni adresse de contact. Les questions relatives à un groupe se
          posent directement dans le groupe, auprès de son chef.
        </p>
      </Section>
    </article>
  );
}
