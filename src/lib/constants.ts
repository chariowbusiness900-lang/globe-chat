export const STORAGE_KEYS = {
  apiKey: "globe_chat_api_key",
  session: "globe_chat_session",
  settings: "globe_chat_settings",
  theme: "globe_chat_theme",
  consent: "globe_chat_consent",
  localDb: "globe_chat_local_db",
  styledCache: "globe_chat_styled_cache",
} as const;

export const AISTUDIO_KEYS_URL = "https://aistudio.google.com/apikey";
export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export const DEMO_SLUG = "cafe-du-monde-7k4x9m2t";
export const DEMO_GROUP_NAME = "Café du monde";

export const LIMITS = {
  maxNicknameLength: 40,
  maxGroupNameLength: 60,
  maxDescriptionLength: 200,
  maxLanguageLabelLength: 40,
  maxCustomInstructions: 400,
  minMessageLength: 100,
  maxMessageLength: 4000,
  minMessagesPerMinute: 1,
  maxMessagesPerMinute: 60,
  initialMessagePage: 80,
  olderMessagePage: 60,
  historyBatchSize: 10,
  realtimeSilenceMs: 30_000,
  safetyNetTickMs: 10_000,
  memberRefreshMs: 60_000,
} as const;

export const SUPABASE_REGIONS = [
  { id: "eu-west-1", label: "Europe de l’Ouest (Irlande)" },
  { id: "eu-central-1", label: "Europe centrale (Francfort)" },
  { id: "us-east-1", label: "États-Unis Est" },
  { id: "sa-east-1", label: "Amérique du Sud (São Paulo)" },
  { id: "ap-south-1", label: "Asie du Sud (Mumbai)" },
  { id: "ap-southeast-1", label: "Asie du Sud-Est (Singapour)" },
] as const;

export const DEFAULT_SUPABASE_REGION = "eu-west-1";

/** Longueur maximale d'une traduction par rapport à l'original (règle anti-empoisonnement). */
export function maxTranslationLength(originalLength: number): number {
  return Math.max(400, originalLength * 3 + 100);
}
