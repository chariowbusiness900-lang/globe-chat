import type { GroupRow, MemberRow, MessageRow, TranslationRow } from "./backend";
import { DEMO_GROUP_NAME, DEMO_SLUG } from "./constants";
import { loadLocalDb, saveLocalDb } from "./localBackend";
import { randomId } from "./utils";
import { DEFAULT_GROUP_SETTINGS } from "@/types/settings";

type LangKey = "french" | "english" | "spanish";

interface SeedMessage {
  author: "ama" | "liam" | "sofia";
  lang: LangKey;
  texts: Record<LangKey, string>;
}

const SEED_MESSAGES: SeedMessage[] = [
  {
    author: "ama",
    lang: "french",
    texts: {
      french: "Bienvenue dans le Café du monde ! Présentez-vous en une phrase, chacun dans sa langue.",
      english: "Welcome to the World Café! Introduce yourself in one sentence, each in your own language.",
      spanish: "¡Bienvenidos al Café del mundo! Preséntense en una frase, cada uno en su idioma.",
    },
  },
  {
    author: "liam",
    lang: "english",
    texts: {
      french: "Salut à tous, je m’appelle Liam et je vous écris depuis Dublin.",
      english: "Hi everyone, I’m Liam and I’m writing from Dublin.",
      spanish: "Hola a todos, soy Liam y les escribo desde Dublín.",
    },
  },
  {
    author: "sofia",
    lang: "spanish",
    texts: {
      french: "Bonjour, je suis Sofía et je vous écris depuis Mexico.",
      english: "Hello, I’m Sofía and I’m writing to you from Mexico City.",
      spanish: "Hola, soy Sofía y les escribo desde Ciudad de México.",
    },
  },
  {
    author: "ama",
    lang: "french",
    texts: {
      french:
        "Ici, chaque message est traduit une seule fois pour tout le groupe, puis mis en cache. Ensuite, tout le monde lit gratuitement.",
      english:
        "Here, every message is translated once for the whole group, then cached. After that, everyone reads for free.",
      spanish:
        "Aquí, cada mensaje se traduce una sola vez para todo el grupo y luego se guarda en caché. Después, todos leen gratis.",
    },
  },
  {
    author: "liam",
    lang: "english",
    texts: {
      french: "C’est pour ça que l’affichage est instantané, même sans clé API.",
      english: "That explains why it feels instant, even without an API key.",
      spanish: "Por eso se siente instantáneo, incluso sin clave de API.",
    },
  },
  {
    author: "sofia",
    lang: "spanish",
    texts: {
      french: "Et si quelqu’un écrit dans une langue que le groupe n’a jamais vue ?",
      english: "And what if someone writes in a language the group has never seen?",
      spanish: "¿Y si alguien escribe en una lengua que el grupo nunca vio?",
    },
  },
  {
    author: "ama",
    lang: "french",
    texts: {
      french:
        "Alors l’application traduit seulement les messages visibles à l’écran, par lots de dix, avec la clé de la personne. Jamais cinq cents appels d’un coup.",
      english:
        "Then the app translates only the messages visible on screen, in batches of ten, with that person’s key. Never five hundred calls at once.",
      spanish:
        "Entonces la aplicación traduce solo los mensajes visibles en pantalla, en lotes de diez, con la clave de esa persona. Nunca quinientas llamadas de golpe.",
    },
  },
  {
    author: "liam",
    lang: "english",
    texts: {
      french:
        "Et rien n’est stocké chez ASSVA Code, c’est bien ça ? Les messages vivent dans la base du chef de groupe.",
      english:
        "And nothing is stored on ASSVA Code servers, right? Messages live in the group owner’s own database.",
      spanish:
        "¿Y no se guarda nada en los servidores de ASSVA Code? Los mensajes viven en la base del dueño del grupo.",
    },
  },
  {
    author: "ama",
    lang: "french",
    texts: {
      french:
        "Exactement. Chacun choisit sa langue, sa variante et son style. Aucune langue n’est imposée, aucune n’est mise en avant.",
      english:
        "Exactly. Everyone picks their own language, variant and style. No language is imposed, none is put forward.",
      spanish:
        "Exactamente. Cada uno elige su idioma, su variante y su estilo. Ningún idioma se impone ni se destaca.",
    },
  },
  {
    author: "sofia",
    lang: "spanish",
    texts: {
      french: "J’adore. On se retrouve dans la prochaine langue.",
      english: "I love it. See you in the next language.",
      spanish: "Me encanta. Nos vemos en el próximo idioma.",
    },
  },
];

const SEED_MEMBERS: Array<{
  handle: "ama" | "liam" | "sofia";
  name: string | null;
  label: string;
  key: LangKey;
  owner: boolean;
}> = [
  { handle: "ama", name: "Ama", label: "Français", key: "french", owner: true },
  { handle: "liam", name: "Liam", label: "English", key: "english", owner: false },
  { handle: "sofia", name: "Sofía", label: "Español", key: "spanish", owner: false },
];

const LABELS: Record<LangKey, string> = {
  french: "Français",
  english: "English",
  spanish: "Español",
};

/** Crée le groupe de démonstration local (idempotent) : trois langues, cache déjà rempli. */
export function ensureDemoGroup(): string {
  const db = loadLocalDb();
  if (db.groups.some((g) => g.slug === DEMO_SLUG)) return DEMO_SLUG;

  const groupId = randomId();
  const now = Date.now();
  const start = now - 96 * 60_000;

  const group: GroupRow = {
    id: groupId,
    slug: DEMO_SLUG,
    name: DEMO_GROUP_NAME,
    description:
      "Groupe de démonstration : trois langues, traductions déjà en cache, aucune clé nécessaire pour lire.",
    settings: { ...DEFAULT_GROUP_SETTINGS },
    created_at: new Date(start - 10 * 60_000).toISOString(),
  };

  const memberIds: Record<string, string> = {};
  const members: MemberRow[] = SEED_MEMBERS.map((seed, index) => {
    const id = randomId();
    memberIds[seed.handle] = id;
    return {
      id,
      group_id: groupId,
      display_name: seed.name,
      language_label: seed.label,
      language_key: seed.key,
      is_owner: seed.owner,
      joined_at: new Date(start - (8 - index) * 60_000).toISOString(),
      last_seen_at: new Date(now - (6 + index) * 60_000).toISOString(),
    };
  });

  const messages: MessageRow[] = [];
  const translations: TranslationRow[] = [];

  SEED_MESSAGES.forEach((seed, index) => {
    const created = new Date(start + index * 9 * 60_000).toISOString();
    const messageId = randomId();
    const authorId = memberIds[seed.author];
    messages.push({
      id: messageId,
      group_id: groupId,
      member_id: authorId,
      original_text: seed.texts[seed.lang],
      detected_language: seed.lang,
      created_at: created,
      deleted_at: null,
    });
    (Object.keys(seed.texts) as LangKey[]).forEach((lang) => {
      if (lang === seed.lang) return;
      translations.push({
        id: randomId(),
        message_id: messageId,
        target_language_key: lang,
        target_language_label: LABELS[lang],
        translated_text: seed.texts[lang],
        created_by_member_id: authorId,
        created_at: created,
      });
    });
  });

  db.groups.push(group);
  db.members.push(...members);
  db.messages.push(...messages);
  db.translations.push(...translations);
  saveLocalDb(db);
  return DEMO_SLUG;
}
