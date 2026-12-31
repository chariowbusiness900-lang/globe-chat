import { z } from "zod";

/** Configuration publique encodée dans le lien d'invitation (#cfg=). */
export const inviteConfigSchema = z.object({
  v: z.literal(1),
  m: z.enum(["supabase", "local"]),
  u: z.string().min(8).optional(),
  k: z.string().min(8).optional(),
});

export type InviteConfig = z.infer<typeof inviteConfigSchema>;

export function isValidInviteConfig(config: InviteConfig): boolean {
  if (config.m === "local") return true;
  if (!config.u || !config.k) return false;
  try {
    const url = new URL(config.u);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Réponse strictement attendue du modèle pour une traduction. */
export const translationResponseSchema = z.object({
  translation: z.string().min(1),
  detectedLanguage: z.string().min(1),
});

export type TranslationResponse = z.infer<typeof translationResponseSchema>;

/** Réponse attendue pour un lot (historique, 10 messages max). */
export const batchTranslationResponseSchema = z.object({
  translations: z.array(
    z.object({
      id: z.string(),
      translation: z.string().min(1),
      detectedLanguage: z.string().optional(),
    }),
  ),
});

export type BatchTranslationResponse = z.infer<typeof batchTranslationResponseSchema>;

/** Réponse de l'API Google pour la liste des modèles. */
export const geminiModelListSchema = z.object({
  models: z
    .array(
      z.object({
        name: z.string(),
        displayName: z.string().optional(),
        supportedGenerationMethods: z.array(z.string()).optional(),
      }),
    )
    .optional(),
});

/** Message posté par la fenêtre OAuth Cloudflare vers l'application. */
export interface ProvisionMessage {
  type: "globe-chat:supabase-ready" | "globe-chat:supabase-error";
  payload?: { url: string; anonKey: string };
  code?: string;
  message?: string;
}
