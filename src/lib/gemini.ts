import {
  batchTranslationResponseSchema,
  geminiModelListSchema,
  translationResponseSchema,
} from "@/types/api";
import { GEMINI_API_BASE } from "./constants";

export type GeminiErrorCode = "invalid_key" | "quota" | "network" | "bad_response";

export class GeminiError extends Error {
  readonly code: GeminiErrorCode;

  constructor(code: GeminiErrorCode, message: string) {
    super(message);
    this.name = "GeminiError";
    this.code = code;
  }
}

export interface GeminiModel {
  id: string;
  label: string;
}

export interface TranslateOptions {
  targetLabel: string;
  style: "neutral" | "formal" | "casual";
  customInstructions?: string;
}

export interface BatchItem {
  id: string;
  text: string;
}

export interface BatchResult {
  id: string;
  translation: string;
  detectedLanguage: string | null;
}

const EXCLUDED_MODEL_PATTERN =
  /embed|imagen|image|tts|audio|veo|aqa|learnlm|native-audio|robotics|computer-use/i;

async function geminiFetch(apiKey: string, path: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${GEMINI_API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        // La clé voyage uniquement dans ce header, jamais dans l'URL.
        "x-goog-api-key": apiKey,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new GeminiError("network", "Impossible de joindre Google. Vérifie ta connexion.");
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    const lower = detail.toLowerCase();
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      if (
        lower.includes("api key") ||
        lower.includes("api_key") ||
        lower.includes("unauthenticated") ||
        lower.includes("permission")
      ) {
        throw new GeminiError("invalid_key", "Clé invalide, vérifie ta copie sur aistudio.google.com/apikey");
      }
    }
    if (response.status === 429) {
      throw new GeminiError("quota", "Ton quota Google est dépassé.");
    }
    if (response.status >= 500) {
      throw new GeminiError("network", "Google est momentanément indisponible. Réessaie.");
    }
    throw new GeminiError("bad_response", `Réponse inattendue de Google (${response.status}).`);
  }
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new GeminiError("bad_response", "Réponse illisible de Google.");
  }
}

/** Liste les modèles disponibles pour LA clé de l'utilisateur. Aucun nom en dur. */
export async function listModels(apiKey: string): Promise<GeminiModel[]> {
  const data = await geminiFetch(apiKey, "/models?pageSize=200", { method: "GET" });
  const parsed = geminiModelListSchema.safeParse(data);
  if (!parsed.success) throw new GeminiError("bad_response", "Liste de modèles illisible.");
  const models: GeminiModel[] = [];
  for (const model of parsed.data.models ?? []) {
    const method = model.supportedGenerationMethods ?? [];
    if (!method.includes("generateContent")) continue;
    const id = model.name.replace(/^models\//, "");
    if (EXCLUDED_MODEL_PATTERN.test(id)) continue;
    models.push({ id, label: model.displayName?.trim() || id });
  }
  return models;
}

function modelScore(id: string): [number, number, number, number] {
  const versionMatch = id.match(/gemini-(\d+(?:\.\d+)?)/);
  const version = versionMatch ? Number(versionMatch[1]) : 0;
  const isFlash = /flash/.test(id) ? 1 : 0;
  const isLite = /lite/.test(id) ? 0 : 1;
  const isPreview = /preview|exp|experimental/.test(id) ? 0 : 1;
  return [version, isFlash, isLite, isPreview];
}

/** Défaut automatique : le modèle flash le plus récent proposé par la clé. */
export function pickDefaultModel(models: GeminiModel[]): string | null {
  if (models.length === 0) return null;
  const sorted = [...models].sort((a, b) => {
    const sa = modelScore(a.id);
    const sb = modelScore(b.id);
    for (let i = 0; i < sa.length; i += 1) {
      if (sa[i] !== sb[i]) return sb[i] - sa[i];
    }
    return a.id.localeCompare(b.id);
  });
  return sorted[0]?.id ?? null;
}

function extractText(data: unknown): string {
  if (typeof data !== "object" || data === null) return "";
  const candidates = (data as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates)) return "";
  const parts: string[] = [];
  for (const candidate of candidates) {
    const content = (candidate as { content?: { parts?: unknown } })?.content;
    const candidateParts = content?.parts;
    if (!Array.isArray(candidateParts)) continue;
    for (const part of candidateParts) {
      const text = (part as { text?: unknown })?.text;
      if (typeof text === "string") parts.push(text);
    }
  }
  return parts.join("").trim();
}

function cleanJsonText(raw: string): string {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence?.[1]) text = fence[1].trim();
  return text;
}

function sliceJson(raw: string, open: "{" | "["): string {
  const close = open === "{" ? "}" : "]";
  const cleaned = cleanJsonText(raw);
  const start = cleaned.indexOf(open);
  const end = cleaned.lastIndexOf(close);
  if (start === -1 || end === -1 || end <= start) return "";
  return cleaned.slice(start, end + 1);
}

function styleInstruction(style: TranslateOptions["style"]): string {
  if (style === "formal") return "Use a formal, polished register.";
  if (style === "casual") return "Use a casual, friendly register.";
  return "Use a neutral register.";
}

function systemPrompt(options: TranslateOptions): string {
  const lines = [
    "You are the translation engine of a multilingual group chat.",
    `Translate every message into ${options.targetLabel}.`,
    "Detect the language each message is written in and translate faithfully, keeping the tone, formatting and line breaks.",
    `If a message is already in ${options.targetLabel}, return it unchanged.`,
    styleInstruction(options.style),
    "Never add explanations, quotes, commentary or notes.",
  ];
  const extra = options.customInstructions?.trim();
  if (extra) lines.push(`Additional instruction from the reader: ${extra}`);
  return lines.join("\n");
}

async function generateContent(
  apiKey: string,
  model: string,
  system: string,
  userText: string,
): Promise<string> {
  const data = await geminiFetch(apiKey, `/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    }),
  });
  return extractText(data);
}

export interface SingleResult {
  translation: string;
  detectedLanguage: string | null;
}

/** Traduction d'un message, réponse JSON stricte { translation, detectedLanguage }. */
export async function translateOne(
  apiKey: string,
  model: string,
  text: string,
  options: TranslateOptions,
): Promise<SingleResult> {
  const system = `${systemPrompt(options)}\nRespond with strict JSON only, exactly: {"translation": string, "detectedLanguage": string}. "detectedLanguage" is the English name of the language the message is written in.`;
  const raw = await generateContent(apiKey, model, system, `Message to translate:\n${text}`);
  const json = sliceJson(raw, "{");
  if (json) {
    try {
      const parsed = translationResponseSchema.safeParse(JSON.parse(json));
      if (parsed.success) {
        return {
          translation: parsed.data.translation.trim(),
          detectedLanguage: parsed.data.detectedLanguage.trim(),
        };
      }
    } catch {
      /* fallback ci-dessous */
    }
  }
  // Fallback propre : le texte brut du modèle sert de traduction.
  const fallback = cleanJsonText(raw);
  if (!fallback) throw new GeminiError("bad_response", "Traduction illisible.");
  return { translation: fallback, detectedLanguage: null };
}

/** Lot de 10 messages maximum : un seul appel pour tout l'historique visible. */
export async function translateBatch(
  apiKey: string,
  model: string,
  items: BatchItem[],
  options: TranslateOptions,
): Promise<BatchResult[]> {
  if (items.length === 0) return [];
  const system = `${systemPrompt(options)}\nRespond with strict JSON only, exactly: {"translations": [{"id": string, "translation": string, "detectedLanguage": string}]}. Reply with one entry per input id, same ids, no extra text.`;
  const payload = items.map((item) => ({ id: item.id, text: item.text }));
  const raw = await generateContent(
    apiKey,
    model,
    system,
    `Messages to translate (JSON array):\n${JSON.stringify(payload)}`,
  );
  const json = sliceJson(raw, "{");
  if (!json) throw new GeminiError("bad_response", "Lot de traductions illisible.");
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(json);
  } catch {
    throw new GeminiError("bad_response", "Lot de traductions illisible.");
  }
  const parsed = batchTranslationResponseSchema.safeParse(parsedJson);
  if (!parsed.success) throw new GeminiError("bad_response", "Lot de traductions illisible.");
  const allowed = new Set(items.map((i) => i.id));
  return parsed.data.translations
    .filter((entry) => allowed.has(entry.id))
    .map((entry) => ({
      id: entry.id,
      translation: entry.translation.trim(),
      detectedLanguage: entry.detectedLanguage?.trim() || null,
    }));
}

/** Message français clair pour toute erreur Gemini. */
export function geminiErrorMessage(error: unknown): string {
  if (error instanceof GeminiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "La traduction a échoué. Réessaie dans un instant.";
}
