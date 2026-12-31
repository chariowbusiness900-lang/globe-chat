export interface ChatMessage {
  id: string;
  groupId: string;
  memberId: string | null;
  originalText: string;
  detectedLanguage: string | null;
  createdAt: string;
  deletedAt: string | null;
}

export interface Translation {
  id: string;
  messageId: string;
  targetLanguageKey: string;
  targetLanguageLabel: string;
  translatedText: string;
  createdByMemberId: string | null;
  createdAt: string;
}

/** Statut discret affiché sous une bulle. */
export type TranslationStatus = "pending" | "cached" | "none";
