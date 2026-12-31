import {
  GeminiError,
  listModels,
  pickDefaultModel,
  translateBatch,
  translateOne,
  type GeminiModel,
} from "./gemini";
import { languageKeyOf, languageLabelOf } from "./languages";
import { maxTranslationLength } from "./constants";
import type { GroupBackend, NewTranslationInput } from "./backend";
import type { ChatMessage, Translation } from "@/types/message";
import type { TranslationStyle } from "@/types/settings";

export interface TranslateEnv {
  backend: GroupBackend;
  memberId: string | null;
  /** Clé Google AI Studio de l'utilisateur courant (locale à l'appareil). */
  apiKey: string | null;
  /** Clé du chef, uniquement si le partage est activé dans le groupe. */
  ownerKey: string | null;
  /** Modèle choisi dans les réglages, sinon sélection automatique. */
  model: string | null;
}

export interface KeyChoice {
  key: string;
  source: "member" | "owner";
}

export class MissingKeyError extends Error {
  constructor() {
    super("Aucune clé Google AI Studio n’est disponible sur cet appareil.");
    this.name = "MissingKeyError";
  }
}

const autoModelCache = new Map<string, string>();

/** Clé utilisable pour traduire : la mienne d'abord, sinon celle du chef si partagée. */
export function resolveKey(env: Pick<TranslateEnv, "apiKey" | "ownerKey">): KeyChoice | null {
  const mine = env.apiKey?.trim();
  if (mine) return { key: mine, source: "member" };
  const owner = env.ownerKey?.trim();
  if (owner) return { key: owner, source: "owner" };
  return null;
}

export async function getAvailableModels(apiKey: string): Promise<GeminiModel[]> {
  return listModels(apiKey);
}

/** Modèle à utiliser : celui des réglages, sinon le flash le plus récent de la clé. */
export async function resolveModel(apiKey: string, preferred: string | null): Promise<string> {
  const chosen = preferred?.trim();
  if (chosen) return chosen;
  const cached = autoModelCache.get(apiKey);
  if (cached) return cached;
  const models = await listModels(apiKey);
  const picked = pickDefaultModel(models);
  if (!picked) {
    throw new GeminiError("bad_response", "Aucun modèle de traduction n’est disponible pour cette clé.");
  }
  autoModelCache.set(apiKey, picked);
  return picked;
}

export type TranslationState = "same" | "cached" | "missing";

/** Cache d'abord : même langue = zéro appel, cache trouvé = zéro appel. */
export function translationState(
  message: ChatMessage,
  myLanguageKey: string,
  cachedForMe: Translation | undefined,
): TranslationState {
  if (message.detectedLanguage && message.detectedLanguage === myLanguageKey) return "same";
  if (cachedForMe) return "cached";
  return "missing";
}

function cleanDetected(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const key = languageKeyOf(raw);
  return key || null;
}

export interface SendTranslationOutcome {
  detectedLanguage: string | null;
  inserted: Translation[];
  failedTargets: number;
}

/**
 * Règle 1 : à l'envoi, l'app traduit pour les langues présentes dans le groupe
 * avec MA clé, et stocke original + traductions dans la base du chef.
 */
export async function translateForSend(params: {
  env: TranslateEnv;
  message: ChatMessage;
  targets: Array<{ key: string; label: string }>;
}): Promise<SendTranslationOutcome> {
  const { env, message, targets } = params;
  const key = env.apiKey?.trim();
  if (!key || targets.length === 0) {
    return { detectedLanguage: null, inserted: [], failedTargets: 0 };
  }
  const model = await resolveModel(key, env.model);
  const rows: NewTranslationInput[] = [];
  let detectedLanguage: string | null = null;
  let firstBlockingError: GeminiError | null = null;
  let failedTargets = 0;

  for (const target of targets) {
    try {
      const result = await translateOne(key, model, message.originalText, {
        targetLabel: target.label,
        style: "neutral",
      });
      const detected = cleanDetected(result.detectedLanguage);
      if (detected && !detectedLanguage) detectedLanguage = detected;
      // Même langue que la cible : rien à stocker pour elle.
      if (detected && detected === target.key) continue;
      const translation = result.translation.trim();
      if (!translation || translation === message.originalText.trim()) continue;
      if (translation.length > maxTranslationLength(message.originalText.length)) continue;
      rows.push({
        messageId: message.id,
        targetLanguageKey: target.key,
        targetLanguageLabel: target.label,
        translatedText: translation,
        createdByMemberId: env.memberId,
      });
    } catch (error) {
      if (error instanceof GeminiError && (error.code === "quota" || error.code === "invalid_key")) {
        firstBlockingError = error;
        break;
      }
      failedTargets += 1;
    }
  }

  let inserted: Translation[] = [];
  try {
    if (rows.length > 0) inserted = await env.backend.insertTranslations(rows);
    if (detectedLanguage) await env.backend.setDetectedLanguage(message.id, detectedLanguage);
  } catch {
    /* la base a refusé : le message reste lisible en original, rien ne bloque */
  }
  if (firstBlockingError) throw firstBlockingError;
  return { detectedLanguage, inserted, failedTargets };
}

export interface FillCacheOutcome {
  inserted: Translation[];
  detected: Record<string, string>;
  usedOwnerKey: boolean;
}

/**
 * Règle 2 et 3 : le premier lecteur d'une langue remplit le cache pour les autres.
 * Lot de 10 messages maximum par appel.
 */
export async function fillCacheForMessages(params: {
  env: TranslateEnv;
  messages: ChatMessage[];
  targetKey: string;
  targetLabel: string;
}): Promise<FillCacheOutcome> {
  const { env, messages, targetKey, targetLabel } = params;
  const choice = resolveKey(env);
  if (!choice) throw new MissingKeyError();
  if (messages.length === 0) return { inserted: [], detected: {}, usedOwnerKey: false };

  const model = await resolveModel(choice.key, env.model);
  const items = messages.map((message) => ({ id: message.id, text: message.originalText }));
  const options = { targetLabel, style: "neutral" as const };

  let results: Array<{ id: string; translation: string; detectedLanguage: string | null }> = [];
  try {
    results = await translateBatch(choice.key, model, items, options);
  } catch (error) {
    if (error instanceof GeminiError && error.code === "bad_response") {
      // Repli propre : un appel par message, sans jamais bloquer l'affichage.
      for (const item of items) {
        try {
          const single = await translateOne(choice.key, model, item.text, options);
          results.push({
            id: item.id,
            translation: single.translation,
            detectedLanguage: single.detectedLanguage,
          });
        } catch (inner) {
          if (inner instanceof GeminiError && (inner.code === "quota" || inner.code === "invalid_key"))
            throw inner;
        }
      }
    } else {
      throw error;
    }
  }

  const byId = new Map(messages.map((m) => [m.id, m]));
  const rows: NewTranslationInput[] = [];
  const detected: Record<string, string> = {};

  for (const result of results) {
    const message = byId.get(result.id);
    if (!message) continue;
    const detectedKey = cleanDetected(result.detectedLanguage);
    if (detectedKey) detected[result.id] = detectedKey;
    if (detectedKey && detectedKey === targetKey) continue;
    const translation = result.translation.trim();
    if (!translation || translation === message.originalText.trim()) continue;
    if (translation.length > maxTranslationLength(message.originalText.length)) continue;
    rows.push({
      messageId: result.id,
      targetLanguageKey: targetKey,
      targetLanguageLabel: targetLabel,
      translatedText: translation,
      createdByMemberId: env.memberId,
    });
  }

  const inserted = rows.length > 0 ? await env.backend.insertTranslations(rows) : [];
  for (const [messageId, language] of Object.entries(detected)) {
    try {
      await env.backend.setDetectedLanguage(messageId, language);
    } catch {
      /* la détection sera refaite au prochain passage, sans conséquence */
    }
  }
  return { inserted, detected, usedOwnerKey: choice.source === "owner" };
}

/**
 * Règle 5 : mon style personnel (formel, familier, instructions libres)
 * retraduit localement avec ma clé, sans jamais écraser le cache du groupe.
 */
export interface StyledOutcome {
  styled: Record<string, string>;
  detected: Record<string, string>;
}

export async function translateStyled(params: {
  env: TranslateEnv;
  messages: ChatMessage[];
  targetKey: string;
  targetLabel: string;
  style: TranslationStyle;
  customInstructions: string;
}): Promise<StyledOutcome> {
  const { env, messages, targetKey, targetLabel, style, customInstructions } = params;
  const choice = resolveKey(env);
  if (!choice || messages.length === 0) return { styled: {}, detected: {} };
  const model = await resolveModel(choice.key, env.model);
  const items = messages.map((message) => ({ id: message.id, text: message.originalText }));
  const results = await translateBatch(choice.key, model, items, {
    targetLabel,
    style,
    customInstructions,
  });
  const styled: Record<string, string> = {};
  const detected: Record<string, string> = {};
  for (const result of results) {
    const text = result.translation.trim();
    const detectedKey = cleanDetected(result.detectedLanguage);
    if (detectedKey) detected[result.id] = detectedKey;
    if (detectedKey && detectedKey === targetKey) continue;
    if (text) styled[result.id] = text;
  }
  return { styled, detected };
}

/** Libellé du français d'une langue détectée, pour l'affichage. */
export function detectedLabel(detectedKey: string | null | undefined): string | null {
  if (!detectedKey) return null;
  return languageLabelOf(detectedKey);
}
