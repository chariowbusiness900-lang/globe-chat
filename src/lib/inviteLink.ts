import { inviteConfigSchema, isValidInviteConfig, type InviteConfig } from "@/types/api";
import { fromBase64Url, toBase64Url } from "./utils";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const SLUG_LENGTH = 24;
const HASH_PREFIX = "cfg=";

/** Slug long aléatoire, impossible à deviner. */
export function generateSlug(length = SLUG_LENGTH): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let slug = "";
  for (let i = 0; i < length; i += 1) {
    slug += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return slug;
}

export function encodeInviteConfig(config: InviteConfig): string {
  return toBase64Url(JSON.stringify(config));
}

export function parseInviteHash(hash: string): InviteConfig | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw.startsWith(HASH_PREFIX)) return null;
  try {
    const json = fromBase64Url(raw.slice(HASH_PREFIX.length));
    const parsed = inviteConfigSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return null;
    return isValidInviteConfig(parsed.data) ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Le lien EST la clé du groupe : config publique encodée dans le fragment. */
export function buildInviteUrl(slug: string, config: InviteConfig): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/g/${slug}#${HASH_PREFIX}${encodeInviteConfig(config)}`;
}

/** Extrait la référence du projet Supabase depuis l'URL (pour le lien "réveiller"). */
export function supabaseProjectRef(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    const [ref] = host.split(".");
    return ref && ref.length >= 10 ? ref : null;
  } catch {
    return null;
  }
}
