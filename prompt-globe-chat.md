# Prompt : Globe Chat (ASSVA Code)

## 1. Mission
Web app de chat de groupe multilingue : chacun écrit et lit dans sa langue. Public : des groupes qui se parlent entre langues différentes. Niveau exigé : production, sans bug critique, sans secret exposé.

## 2. Hiérarchie de marque
- Produit : Globe Chat. Entreprise : ASSVA Code.
- "Globe Chat, un projet d'ASSVA Code" uniquement dans le footer, les mentions légales et le README.
- Header : "Globe Chat". Footer : "© 2026 Globe Chat - Un projet d'ASSVA Code".
- Tagline : "Chacun parle sa langue. Tout le monde se comprend."
- Aucune page contact, aucun email, aucun numéro, aucun formulaire.

## 3. Rôle de l'agent, dans l'ordre
1. Lire AVANCEMENT.md s'il existe, et reprendre à l'étape non cochée.
2. Vérifier la base de code existante (src/, supabase/install.sql, functions/).
3. Pour chaque étape : coder, lancer `npm run build` (0 erreur TypeScript), tester, commit, cocher dans AVANCEMENT.md.
4. S'arrêter et demander si un accès manque (GitHub, Cloudflare, Supabase, secret OAuth). Ne jamais prétendre avoir déployé.

## 4. Stack
Vite, React 19, TypeScript strict (pas de `any`), Tailwind CSS v4, React Router, Zustand, Zod, lucide-react, ESLint, Prettier.
Supabase JS côté navigateur, avec la configuration du chef de groupe.
Cloudflare Pages Functions uniquement pour l'échange OAuth Supabase.
Interdit : Google Sheets, clé IA côté serveur, annuaire central, service_role, build single-file.

Choix retenu : Pages + Functions plutôt que Workers séparés, car le callback OAuth tient dans une Function Pages. Alternative écartée : Worker dédié, plus de pièces à déployer. Source : documentation Cloudflare Pages Functions (à vérifier en ligne).

## 5. Design system
- Clair : fond #EFF6FF, cartes #FFFFFF, bordures #DBEAFE, texte #0B1220, texte secondaire #475569, primaire #2563EB, primaire survol #1D4ED8.
- Sombre : fond #050B1A, cartes #0A152E, texte #EFF6FF, texte secondaire #94A3B8, primaire #3B82F6, primaire survol #2563EB.
- Thème clair / sombre / système, défaut système, bascule Sun/Moon, clé localStorage "globe_chat_theme", script anti-flash dans index.html.
- Typographie : Inter. Titres semibold, tracking-tight, couleur primaire.
- Rayons : cartes 16px, boutons et champs 12px. Ombre : shadow-sm uniquement.
- États : vide (message + action), chargement (indicateur discret), erreur (ErrorBanner avec action).
- Pas d'emoji nulle part. Icônes lucide-react uniquement.

## 6. Arborescence (une responsabilité par fichier, 200 lignes max par composant)
- functions/api/supabase/callback.ts : échange du code OAuth, secrets côté Cloudflare seulement.
- supabase/install.sql : schéma complet, idempotent, source unique.
- src/lib/memberSecret.ts : secret d'appareil par groupe, hash SHA-256.
- src/lib/supabase.ts : client Supabase du chef, en-têtes x-group-slug et x-member-secret.
- src/lib/gemini.ts, translate.ts, languages.ts, inviteLink.ts, storage.ts : une fonction par responsabilité, pas de logique dans les composants.
- src/components/... : composants présentationnels.
- src/pages/ : Home, Group, Privacy, Terms, Legal.

## 7. Sécurité et données
- Identité : member_id généré sur l'appareil. Secret aléatoire de 256 bits par groupe et par appareil, dans localStorage "globe_chat_secret:<slug>". Seul son hash SHA-256 part en base (members.secret_hash). Le serveur ne fait confiance à aucun identifiant envoyé en clair.
- RLS : lecture et écriture limitées au groupe du lien ; impossible de lister d'autres groupes ; impossible de modifier le message d'un autre ; traduction en cache immuable pour les membres.
- Clé Gemini : localStorage "globe_chat_api_key" uniquement. Envoyée en en-tête x-goog-api-key, jamais dans une URL, jamais dans un log. Affichée masquée : 4 premiers + "..." + 4 derniers caractères.
- Aucun nom de modèle Gemini en dur : liste récupérée avec la clé, filtre generateContent, défaut = flash le plus récent.
- Validation de la clé : trim() non vide uniquement. Erreur 400/401/403 : "Clé invalide, vérifie ta copie sur aistudio.google.com/apikey".
- Anti-spam dans la base du chef : 2000 caractères max, messages par minute réglables (triggers SQL).
- Aucune clé service_role, nulle part, jamais demandée ni stockée.

## 8. Fonctionnalités et messages exacts
- Connexion Supabase : bouton "Connecter Supabase", OAuth 2.0 + PKCE, state anti-CSRF. Erreurs : "Autorisation refusée." / "Limite de projets gratuits atteinte." / "Tu n'as pas la permission sur cette organisation."
- Projet en pause : écran "Le Supabase du chef est en pause, il doit le réveiller dans son dashboard", lien vers le projet, bouton Réessayer. Jamais de bascule silencieuse.
- Traduction : une fois par message, résultat en cache dans la base du chef. Erreur quota : "Ton quota Google est dépassé."
- Temps réel : Realtime sur messages, members, translations. Sans événement pendant 30 s onglet visible : rechargement silencieux.
- Suppression : chacun supprime ses messages ; le chef supprime tout. Export personnel en JSON ou texte.

## 9. Pages légales
/confidentialite, /conditions, /mentions-legales. Confidentialité : données chez le chef, pas chez ASSVA Code ; clé Gemini sur l'appareil ; token Supabase jeté après installation ; aucun traceur ; 16 ans minimum.

## 10. Qualité
TypeScript strict, zéro `any`, zéro console.log sensible, README avec architecture et création de l'app OAuth pas à pas.

## 11. Vérifications avant livraison (à exécuter réellement)
1. `npm run build` : 0 erreur.
2. `grep -r "x-member-id" src functions` : 0 résultat.
3. `grep -r "service_role" src functions` : 0 résultat.
4. `grep -r "gemini-" src` : aucun nom de modèle en dur.
5. `grep -rP "[\x{1F300}-\x{1FAFF}]" src` : 0 emoji.
6. Schéma installé sur le projet de démo : tables groups, members (avec secret_hash), messages, translations présentes.
7. Test : un membre avec un mauvais secret ne peut ni lire les messages ni écrire.

## 12. Format de la réponse finale
Liste courte : URL GitHub, URL Cloudflare Pages, actions manuelles restantes (OAuth App, secrets, schéma si non installé). Ne jamais dire "testé" ou "déployé" sans l'avoir vérifié.
