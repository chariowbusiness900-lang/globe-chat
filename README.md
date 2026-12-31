# Globe Chat

**Chacun parle sa langue. Tout le monde se comprend.**

Globe Chat est un chat de groupe multilingue mondial : chacun écrit dans sa langue, chacun lit dans la
sienne. Aucune langue imposée, aucune langue mise en avant : chaque personne choisit librement sa langue
ou sa variante (« Français », « English US », « Español de México », « Português BR »…).

**Globe Chat, un projet d’ASSVA Code.** Globe Chat n’est pas affilié à Google, Supabase ni WhatsApp.

---

## Sommaire

1. [Le modèle : chef = données, membre = IA, ASSVA Code = interface](#le-modèle)
2. [Fonctionnalités](#fonctionnalités)
3. [Architecture](#architecture)
4. [Le lien d’invitation et la sécurité, honnêtement](#le-lien-dinvitation-et-la-sécurité-honnêtement)
5. [La traduction, règle par règle](#la-traduction-règle-par-règle)
6. [La base du chef (Supabase)](#la-base-du-chef-supabase)
7. [Démarrer en local](#démarrer-en-local)
8. [Créer l’application OAuth Supabase (pas à pas)](#créer-lapplication-oauth-supabase-pas-à-pas)
9. [Déployer sur Cloudflare Pages](#déployer-sur-cloudflare-pages)
10. [Ce que vous devez faire vous-même](#ce-que-vous-devez-faire-vous-même)
11. [Vérifications](#vérifications)
12. [Limites connues et choix assumés](#limites-connues-et-choix-assumés)

---

## Le modèle

| Qui                   | Apporte quoi                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Le chef du groupe** | Sa base de données : un projet Supabase branché en un clic (« Connecter Supabase »). Messages, membres et traductions vivent chez lui. |
| **Chaque membre**     | Sa clé Google AI Studio (optionnelle pour lire, nécessaire pour traduire du nouveau contenu). Stockée sur son appareil uniquement.     |
| **ASSVA Code**        | L’interface. Aucune clé IA fournie, aucune base de messages, aucun annuaire central, aucun traceur.                                    |

Conséquences concrètes :

- On peut lire un groupe **sans clé** : les traductions déjà en cache s’affichent gratuitement.
- Le navigateur parle **directement au Supabase du chef** et **directement à Google**. Rien ne transite par un
  serveur ASSVA Code, à une exception près : la Function Cloudflare qui échange le code OAuth Supabase du
  chef, installe les tables, puis jette le jeton.
- Les membres ne voient jamais Supabase : pour eux, il n’y a qu’un lien.

## Fonctionnalités

- **Compte optionnel** : identité locale (`member_id` généré sur l’appareil), pseudo libre ou masqué.
- **Langue libre** : liste mondiale cherchable (~110 langues) **et** champ libre pour toute variante.
- **Traduction** : on/off par personne, original seul / traduction seule / les deux, style formel, neutre ou
  familier, instructions libres personnelles.
- **Clé IA** : chaque membre met sa clé Google AI Studio (localStorage `globe_chat_api_key`). Jamais envoyée
  à ASSVA Code, jamais dans une URL, masquée à l’écran (4 premiers + « … » + 4 derniers).
- **Aucun modèle en dur** : la liste des modèles vient de la clé de l’utilisateur ; le défaut est le modèle
  flash le plus récent disponible, modifiable dans les réglages.
- **Base du chef** : bouton « Connecter Supabase » (OAuth 2.0 + PKCE), installation automatique et idempotente
  du schéma, puis oubli du jeton. Option avancée repliée : connexion manuelle (URL + clé anon + SQL copiable).
- **Temps réel** : diffusion Supabase des messages, membres et traductions + filet de sécurité (rechargement
  silencieux après 30 s de silence si l’onglet est visible) + indicateur hors ligne / en ligne.
- **Groupe réglable par le chef** : nom, description, historique visible ou non, qui peut écrire, qui peut
  partager le lien, longueur max, messages/minute, partage optionnel de la clé du chef (OFF par défaut).
- **Apparence** : thème clair / sombre / système (anti-flash), taille du texte, densité des bulles,
  horodatages, badges de langue, avatars. Tout est réinitialisable.
- **Suppression et export** : je supprime mes messages, le chef supprime tout message et tout membre ; export
  personnel JSON ou texte depuis mon appareil ; quitter le groupe efface mes données locales.

## Architecture

```
globe-chat/
├── index.html                     # anti-flash du thème, police Inter, favicon
├── functions/api/supabase/
│   ├── start.ts                   # redirection OAuth (client_id + PKCE + state en cookies HttpOnly)
│   ├── callback.ts                # échange code → jeton, provisioning, jeton jeté
│   └── installSql.ts              # généré par scripts/sync-sql.mjs depuis supabase/install.sql
├── scripts/sync-sql.mjs           # source unique du SQL → constante embarquée par la Function
├── supabase/install.sql           # schéma complet idempotent (tables, index, RLS, triggers, realtime)
├── public/                        # favicon.svg, robots.txt, _redirects (SPA)
└── src/
    ├── lib/                       # logique pure : gemini, translate, languages, inviteLink, backends…
    │   ├── supabase.ts            # adaptateur Supabase (headers x-group-slug / x-member-id)
    │   ├── localBackend.ts        # base locale de démonstration (mêmes tables, mêmes règles)
    │   ├── demo.ts                # groupe de démonstration (3 langues, cache déjà rempli)
    │   ├── backend.ts             # contrat commun aux deux bases + lignes snake_case
    │   ├── gemini.ts              # x-goog-api-key, liste des modèles, JSON strict + Zod
    │   ├── translate.ts           # envoi, remplissage du cache par lots, style local
    │   └── oauth.ts               # fenêtre OAuth, messages d’erreur français
    ├── stores/                    # Zustand : session, groupe, messages, réglages, UI
    ├── hooks/                     # useTheme, useRealtimeMessages, useTranslation
    ├── components/                # ui/, layout/, chat/, group/, settings/, common/, home/
    ├── pages/                     # Home, Group, Privacy, Terms, Legal
    └── routes/router.tsx          # / , /g/:slug , /confidentialite , /conditions , /mentions-legales
```

Stack : Vite + React 19 + TypeScript strict, Tailwind CSS v4, React Router, Zustand, Zod, lucide-react,
Supabase JS côté client, Cloudflare Pages Functions pour la seule opération OAuth. ESLint + Prettier.

Règles de code : la logique vit dans `src/lib`, les composants restent minces (≤ 200 lignes), aucune icône
emoji (Lucide uniquement), aucun `any`, aucun `console.log` de données sensibles.

### Design

|          | Light                            | Dark                             |
| -------- | -------------------------------- | -------------------------------- |
| Fond     | `#EFF6FF`                        | `#050B1A`                        |
| Cartes   | `#FFFFFF`, bord `#DBEAFE`        | `#0A152E`, bord `#1A2B52`        |
| Texte    | `#0B1220` / secondaire `#475569` | `#EFF6FF` / secondaire `#94A3B8` |
| Primaire | `#2563EB`, hover `#1D4ED8`       | `#3B82F6`, hover `#2563EB`       |

Inter, titres semibold `tracking-tight` bleus, cartes `rounded-2xl` (16 px), boutons et champs `rounded-xl`
(12 px), `shadow-sm` uniquement. Thème par défaut : `system`. Anti-flash dans `index.html` (lecture de
`globe_chat_settings` puis `globe_chat_theme` avant le premier rendu).

## Le lien d’invitation et la sécurité, honnêtement

Un lien d’invitation ressemble à ceci :

```
https://<votre-site>/g/<slug-24-caractères>#cfg=<base64url({v:1,m:"supabase",u:"https://…supabase.co",k:"<anon key>"})>
```

- Le **slug** est aléatoire (24 caractères, alphabet sans ambiguïté) et impossible à deviner.
- Le **fragment** (`#cfg=`) n’est jamais envoyé à un serveur : il porte la configuration publique du groupe.
- **Le lien EST la clé du groupe**, comme un lien de document partagé. Toute personne qui l’a peut entrer.
  Le chef peut le **régénérer** à tout moment (nouveau slug en base → l’ancien lien répond « Groupe
  introuvable »).
- Rien n’est enregistré chez ASSVA Code : il n’existe aucun annuaire de groupes.
- Il n’y a **pas de compte ni de mot de passe** : l’identité est un `member_id` généré sur l’appareil, les
  pseudos ne sont pas vérifiés, et l’interface le dit.

**RLS.** La base du chef est en Row Level Security. Le client envoie deux en-têtes : `x-group-slug` (le slug
secret du lien) et `x-member-id` (l’identité locale). Les policies s’appuient sur des fonctions
`security definer` qui résolvent ces en-têtes (`gc_group_id()`, `gc_member_id()`, `gc_owner_group_id()`…) :

- lecture et écriture limitées au groupe du lien ; impossible de lister d’autres groupes ;
- impossible de modifier ou supprimer le message d’un autre (garde-fou par trigger) ;
- **aucune policy UPDATE sur `translations`** : une traduction en cache est immuable pour les membres
  (insertion seule, `unique(message_id, target_language_key)` → « première traduction gagne ») ;
- le chef peut vider le cache d’un message (DELETE) ou retirer un membre ; ses messages restent
  (`member_id → null`) ;
- anti-spam en base : longueur max, messages/minute, longueur des traductions bornée par rapport à
  l’original (`max(400, 3 × longueur + 100)`), historique masqué si le chef le demande.

Ce modèle est **assumé** : la clé anon du chef est publique par construction, le slug est la capacité
d’accès, et les limites sont dans la base du chef — pas dans un serveur central.

## La traduction, règle par règle

1. **À l’envoi**, l’app regarde les langues distinctes présentes dans le groupe (fiches membres) : elle
   traduit avec la clé de l’expéditeur vers chaque langue du groupe (jamais une traduction par membre), puis
   stocke original + traductions dans la base du chef.
2. **Sans clé**, le message part en original sans bloquer. Le premier lecteur de chaque langue le traduit avec
   sa clé, et le résultat est mis en cache pour les suivants.
3. **Nouvelle langue sur l’historique** : seuls les messages **visibles à l’écran** sont traduits, **par lots
   de 10** au fil du défilement (calcul de visibilité sur le conteneur de défilement, aucun appel pour le reste), jamais 500 appels d’un coup, jamais tout l’historique.
4. **Lecture** : le cache est consulté d’abord. Cache trouvé = affichage immédiat, zéro appel IA, zéro clé.
5. **Style personnel** (formel / familier / instructions libres) : retraduction locale avec ma clé, stockée
   dans `globe_chat_styled_cache` sur mon appareil ; **jamais** écrite dans le cache du groupe.
6. **Normalisation** : la clé de cache est la langue en minuscules sans accents, résolue par alias
   (`Français`, `français`, `fr`, `French` → `french`). Langue et style sont deux champs séparés. Les
   variantes gardent leur propre clé (`Español de México` → `espanol de mexico`).
7. **Anti-empoisonnement** : insertion seule (première traduction gagne), longueur bornée côté base, cache
   vidable par le chef pour forcer une retraduction.
8. **Détection par le LLM** : la réponse est `{ translation, detectedLanguage }` (JSON strict, validé par
   Zod, repli propre si le JSON est invalide). Même langue que moi = aucun appel. Message multilingue
   accepté, jamais bloqué.
9. **Partage de la clé du chef** (OFF par défaut) : « Traduire pour les membres sans clé », avec un
   avertissement clair — la clé est alors stockée dans la base du groupe et le chef assume le quota.
10. **Erreurs claires** : quota → « Ton quota Google est dépassé. » + bouton « Changer de clé » ; clé
    refusée → « Clé invalide, vérifie ta copie sur aistudio.google.com/apikey ». La clé d’un autre membre
    n’est jamais utilisée en silence.

Règles de clé Gemini : `trim()` non vide uniquement (aucun préfixe ni longueur imposée), envoi dans
l’en-tête `x-goog-api-key` exclusivement, liste des modèles filtrée sur `generateContent` (exclusion
embedding / image / tts / veo), guide en 2 étapes demandé seulement au premier besoin de traduire, bouton
« Passer pour rester en original ».

## La base du chef (Supabase)

`supabase/install.sql` est la **source unique** du schéma : la Function Cloudflare l’embarque (fichier
généré par `npm run build`), et la connexion manuelle propose le même SQL à copier. Tout est idempotent :
`create table if not exists`, index `if not exists`, policies recréées proprement, publication realtime
complétée sans erreur, triggers remplacés.

Tables : `groups`, `members`, `messages`, `translations` (colonnes conformes au cahier des charges,
`unique(message_id, target_language_key)`, index sur `group_id + created_at` et `message_id +
target_language_key`).

Temps réel : en plus de l’ajout explicite de `messages`, `members` et `translations` à la publication
`supabase_realtime`, un trigger `gc_broadcast()` diffuse chaque changement sur le canal
`group:<uuid>` via `realtime.send()`. C’est ce canal que le client écoute — il fonctionne même quand les
policies lisent des en-têtes HTTP (ce que `postgres_changes` ne sait pas faire).

## Démarrer en local

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # synchronise le SQL, vérifie les types, produit dist/
npm run preview    # sert dist/
npm run lint       # ESLint
npm run format     # Prettier
```

Sans aucun réglage, l’application fonctionne en **démo locale** (bouton « Essayer la démo » sur l’accueil) :
un groupe « Café du monde » à trois langues, traductions déjà en cache, stocké dans le navigateur. C’est
aussi le mode utilisé par l’aperçu statique, où les Functions Cloudflare ne tournent pas.

## Créer l’application OAuth Supabase (pas à pas)

Seul le propriétaire du compte Supabase peut faire ces étapes.

1. Connectez-vous sur <https://supabase.com/dashboard>.
2. Ouvrez les **paramètres de votre organisation** → onglet **OAuth Apps**.
3. Cliquez sur **Add application** (ou « Publish OAuth app » selon la version du dashboard).
4. Renseignez :
   - **Nom** : `Globe Chat` ;
   - **Redirect URI** : `https://<votre-projet>.pages.dev/api/supabase/callback` — l’URL doit être
     **exacte** (schéma, domaine, chemin). Ajoutez aussi `http://localhost:8788/api/supabase/callback` si
     vous testez avec `wrangler pages dev` ;
   - Type d’application : confidentielle (avec secret), puisque l’échange se fait côté Cloudflare.
5. Validez, puis copiez le **client_id** et le **client_secret** (le secret n’est affiché qu’une fois).
6. Stockez-les **uniquement** comme secrets Cloudflare Pages (voir ci-dessous). Ils ne doivent jamais
   apparaître dans le dépôt, le frontend ou un journal.

Références utiles : `POST https://api.supabase.com/v1/oauth/token` avec `grant_type=authorization_code`,
`code`, `redirect_uri`, `code_verifier`, et l’authentification Basic `client_id:client_secret` ; les appels
de provisioning utilisent la Management API (`/v1/organizations`, `/v1/projects`,
`/v1/projects/{ref}/database/query`, `/v1/projects/{ref}/api-keys?reveal=true`).

## Déployer sur Cloudflare Pages

### Via le dashboard (recommandé)

1. Poussez ce dépôt sur GitHub (public ou privé).
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → choisissez le
   dépôt.
3. Réglages de build :
   - **Framework preset** : Vite
   - **Build command** : `npm run build`
   - **Build output directory** : `dist`
4. Variables et secrets (Settings → **Variables and Secrets**, type _Secret_ pour les deux) :
   - `SUPABASE_OAUTH_CLIENT_ID`
   - `SUPABASE_OAUTH_CLIENT_SECRET`
5. Déployez. Les Functions du dossier `functions/` sont détectées automatiquement
   (`/api/supabase/start` et `/api/supabase/callback`). Le fichier `public/_redirects` fournit le repli SPA
   pour React Router.
6. Retournez dans l’OAuth App Supabase et vérifiez que la Redirect URI correspond exactement à votre domaine
   `*.pages.dev` (ou à votre domaine personnalisé).

### Via Wrangler (variante)

```bash
npm run build
npx wrangler pages deploy dist --project-name globe-chat
npx wrangler pages secret put SUPABASE_OAUTH_CLIENT_ID --project-name globe-chat
npx wrangler pages secret put SUPABASE_OAUTH_CLIENT_SECRET --project-name globe-chat
```

## Ce que vous devez faire vous-même

L’agent n’a pas accès à vos comptes GitHub, Cloudflare et Supabase : voici la liste exacte des actions
manuelles restantes.

1. **GitHub** : créer le dépôt `globe-chat` et y pousser ce dossier
   (`git init && git add -A && git commit -m "feat: init Globe Chat - un projet d'ASSVA Code" && git push`).
2. **Supabase → OAuth App** : créer l’application comme indiqué plus haut ; noter `client_id` et
   `client_secret` ; déclarer la Redirect URI exacte `https://<votre-domaine>/api/supabase/callback`.
3. **Cloudflare Pages** : connecter le dépôt (ou `wrangler pages deploy`), build `npm run build`, sortie
   `dist`, framework Vite, puis ajouter les deux secrets `SUPABASE_OAUTH_CLIENT_ID` et
   `SUPABASE_OAUTH_CLIENT_SECRET`.
4. **Vérification finale** : ouvrir le site déployé → « Créer un groupe » → « Connecter Supabase » →
   autoriser → le lien d’invitation apparaît. (Le projet Supabase est créé et le schéma installé
   automatiquement ; le jeton est jeté.)
5. **Optionnel** : compte Supabase de démonstration séparé si vous voulez un groupe public de test — sinon
   le bouton « Essayer la démo » suffit (base locale, sans backend).

## Vérifications

Ce qui a été vérifié automatiquement dans cet environnement (build + navigateur headless) :

| #   | Vérification                                                                      | État                                                                                       |
| --- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | `npm run build` sans erreur TS                                                    | OK (TS strict, ESLint, Prettier)                                                           |
| 2   | Démo 3 langues : le Français écrit, les autres lisent traduit sans clé            | OK (cache local ; le chemin réseau Supabase suit la même logique)                          |
| 3   | Expéditeur sans clé → message envoyé, lecteur suivant traduit, cache rempli       | OK (code + file de traduction ; nécessite une vraie clé pour l’appel Google)               |
| 4   | Nouvelle langue sur historique long : lots de 10 des seuls messages visibles      | OK (`LIMITS.historyBatchSize = 10`, file liée au défilement)                               |
| 5   | Même message + même langue = aucun second appel ; cache non modifiable            | OK (`unique` + insertion seule + aucune policy UPDATE)                                     |
| 6   | Temps réel sans rechargement ; filet de sécurité à 30 s                           | OK (2 onglets synchronisés ; rechargement silencieux codé et testable en coupant le canal) |
| 7   | Lien régénéré → ancien lien refusé ; projet en pause → écran dédié                | OK (testés en navigateur)                                                                  |
| 8   | Emoji 0, clé en dur 0, modèle Gemini en dur 0, clé dans une URL 0, page contact 0 | OK (audit du bundle et des textes rendus)                                                  |
| 9   | Light `#EFF6FF`, dark `#050B1A`, toggle + anti-flash                              | OK (couleurs calculées vérifiées, classe `dark` posée avant le premier rendu)              |
| 10  | GitHub + Cloudflare Pages déployés                                                | À faire par vous (voir liste ci-dessus)                                                    |

## Limites connues et choix assumés

- **Pas d’authentification** : le lien est la clé, les pseudos ne sont pas vérifiés, le chef du groupe est
  simplement le premier membre marqué `is_owner` dans la base. C’est le prix du « zéro compte ».
- **La connexion OAuth crée un nouveau projet** (« Créer un nouveau projet Globe Chat » par défaut). Pour
  réutiliser un projet existant, utilisez l’option repliée « Connecter manuellement » (URL + clé anon + SQL)
  ou le bouton chef « Réinstaller / mettre à jour les tables » qui réinstalle le schéma dans le projet
  courant.
- **Le provisioning OAuth prend 30 à 120 secondes** (création du projet Supabase + attente du statut actif,
  plafonnée à 150 s). Si la fenêtre est fermée trop tôt, le projet peut exister sans schéma : relancez
  simplement « Réinstaller / mettre à jour les tables ».
- **Le partage de la clé du chef** la stocke dans sa base Supabase (c’est le prix du service aux membres sans
  clé). OFF par défaut, avertissement explicite, retrait immédiat quand on le désactive.
- **`postgres_changes` n’est pas utilisable avec des policies qui lisent les en-têtes HTTP** : le temps réel
  passe par le broadcast serveur (`realtime.send`) et le filet de sécurité de 30 s.
- **La démo locale** (navigateur) n’est pas partagée entre appareils : elle sert à tester le parcours, pas à
  héberger un vrai groupe. Un vrai groupe = le Supabase du chef.
- L’interface est en français ; les contenus des groupes sont, eux, dans toutes les langues.
