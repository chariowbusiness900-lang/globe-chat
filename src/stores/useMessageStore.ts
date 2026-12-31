import { create } from "zustand";
import { LIMITS } from "@/lib/constants";
import type { GroupBackend } from "@/lib/backend";
import { languageKeyOf } from "@/lib/languages";
import type { ChatMessage, Translation } from "@/types/message";

interface MessageState {
  messages: ChatMessage[];
  translations: Record<string, Record<string, Translation>>;
  /** Retraductions locales de MON style : jamais stockées dans la base. */
  styled: Record<string, string>;
  styledSignature: string | null;
  pendingIds: Record<string, true>;
  loading: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  online: boolean;
  lastEventAt: number;

  reset(): void;
  loadInitial(backend: GroupBackend, groupId: string): Promise<void>;
  loadOlder(backend: GroupBackend, groupId: string): Promise<void>;
  reloadLatest(backend: GroupBackend, groupId: string): Promise<void>;
  send(
    backend: GroupBackend,
    input: { groupId: string; memberId: string; originalText: string },
  ): Promise<ChatMessage>;
  upsertMessage(message: ChatMessage): void;
  removeMessage(id: string): void;
  updateMessageDetected(id: string, detected: string): void;
  applyTranslation(translation: Translation): void;
  applyTranslations(translations: Translation[]): void;
  removeTranslation(messageId: string, languageKey: string): void;
  removeTranslationsForMessage(messageId: string): void;
  setPending(id: string, pending: boolean): void;
  setStyled(texts: Record<string, string>, signature: string): void;
  setOnline(online: boolean): void;
  markEvent(): void;
}

function groupTranslations(rows: Translation[]): Record<string, Record<string, Translation>> {
  const map: Record<string, Record<string, Translation>> = {};
  for (const row of rows) {
    const bucket = map[row.messageId] ?? {};
    bucket[row.targetLanguageKey] = row;
    map[row.messageId] = bucket;
  }
  return map;
}

function sortMessages(list: ChatMessage[]): ChatMessage[] {
  return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export const useMessageStore = create<MessageState>()((set, get) => ({
  messages: [],
  translations: {},
  styled: {},
  styledSignature: null,
  pendingIds: {},
  loading: true,
  loadingOlder: false,
  hasMore: false,
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  lastEventAt: Date.now(),

  reset: () =>
    set({
      messages: [],
      translations: {},
      styled: {},
      styledSignature: null,
      pendingIds: {},
      loading: true,
      loadingOlder: false,
      hasMore: false,
      lastEventAt: Date.now(),
    }),

  loadInitial: async (backend, groupId) => {
    set({ loading: true });
    try {
      const rows = await backend.listMessages(groupId, { limit: LIMITS.initialMessagePage });
      let translations: Record<string, Record<string, Translation>> = {};
      try {
        const cached = await backend.listTranslations(rows.map((m) => m.id));
        translations = groupTranslations(cached);
      } catch {
        translations = {};
      }
      set({
        messages: sortMessages(rows),
        translations,
        loading: false,
        hasMore: rows.length >= LIMITS.initialMessagePage,
        lastEventAt: Date.now(),
      });
    } catch {
      set({ loading: false });
    }
  },

  loadOlder: async (backend, groupId) => {
    const { messages, loadingOlder, hasMore } = get();
    if (loadingOlder || !hasMore) return;
    const oldest = messages[0]?.createdAt;
    if (!oldest) return;
    set({ loadingOlder: true });
    try {
      const rows = await backend.listMessages(groupId, {
        limit: LIMITS.olderMessagePage,
        before: oldest,
      });
      const known = new Set(get().messages.map((m) => m.id));
      const fresh = rows.filter((m) => !known.has(m.id));
      let translations = get().translations;
      if (fresh.length > 0) {
        try {
          const cached = await backend.listTranslations(fresh.map((m) => m.id));
          translations = { ...translations, ...groupTranslations(cached) };
        } catch {
          /* cache partiel accepté */
        }
      }
      set({
        messages: sortMessages([...fresh, ...get().messages]),
        translations,
        hasMore: rows.length >= LIMITS.olderMessagePage,
        loadingOlder: false,
      });
    } catch {
      set({ loadingOlder: false });
    }
  },

  reloadLatest: async (backend, groupId) => {
    try {
      const rows = await backend.listMessages(groupId, { limit: LIMITS.initialMessagePage });
      const current = get().messages;
      const incomingIds = new Set(rows.map((r) => r.id));
      const oldestIncoming = rows[0]?.createdAt ?? "";
      const newer = current.filter((m) => m.createdAt >= oldestIncoming && !incomingIds.has(m.id));
      const older = current.filter((m) => m.createdAt < oldestIncoming);
      const changed = rows.some((row) => {
        const existing = current.find((m) => m.id === row.id);
        return (
          !existing ||
          existing.originalText !== row.originalText ||
          existing.detectedLanguage !== row.detectedLanguage ||
          existing.deletedAt !== row.deletedAt
        );
      });
      if (!changed && newer.length === 0) {
        set({ lastEventAt: Date.now() });
        return;
      }
      let translations = get().translations;
      const missingIds = rows.filter((row) => !current.some((m) => m.id === row.id)).map((r) => r.id);
      if (missingIds.length > 0) {
        try {
          const cached = await backend.listTranslations(missingIds);
          translations = { ...translations, ...groupTranslations(cached) };
        } catch {
          /* cache partiel accepté */
        }
      }
      const removedIds = new Set(newer.map((m) => m.id));
      set({ messages: sortMessages([...older, ...rows]), translations, lastEventAt: Date.now() });
      if (removedIds.size > 0) {
        const nextTranslations = { ...translations };
        removedIds.forEach((id) => delete nextTranslations[id]);
        set({ translations: nextTranslations });
      }
    } catch {
      /* le prochain tick réessaiera */
    }
  },

  send: async (backend, input) => {
    const message = await backend.sendMessage(input);
    get().upsertMessage(message);
    return message;
  },

  upsertMessage: (message) => {
    const { messages } = get();
    const index = messages.findIndex((m) => m.id === message.id);
    if (index === -1) {
      set({ messages: sortMessages([...messages, message]) });
    } else {
      const next = [...messages];
      next[index] = message;
      set({ messages: next });
    }
  },

  removeMessage: (id) => {
    const { messages, translations } = get();
    const nextTranslations = { ...translations };
    delete nextTranslations[id];
    set({ messages: messages.filter((m) => m.id !== id), translations: nextTranslations });
  },

  updateMessageDetected: (id, detected) => {
    const { messages } = get();
    set({
      messages: messages.map((m) =>
        m.id === id && !m.detectedLanguage ? { ...m, detectedLanguage: detected } : m,
      ),
    });
  },

  applyTranslation: (translation) => {
    const { translations } = get();
    const forMessage = { ...(translations[translation.messageId] ?? {}) };
    forMessage[translation.targetLanguageKey] = translation;
    set({ translations: { ...translations, [translation.messageId]: forMessage } });
  },

  applyTranslations: (rows) => {
    if (rows.length === 0) return;
    const { translations } = get();
    const next = { ...translations };
    for (const row of rows) {
      const forMessage = { ...(next[row.messageId] ?? {}) };
      forMessage[row.targetLanguageKey] = row;
      next[row.messageId] = forMessage;
    }
    set({ translations: next });
  },

  removeTranslation: (messageId, languageKey) => {
    const { translations } = get();
    const bucket = translations[messageId];
    if (!bucket) return;
    const nextBucket = { ...bucket };
    const key = languageKeyOf(languageKey);
    const match = Object.keys(nextBucket).find((k) => k === languageKey || languageKeyOf(k) === key);
    if (match) delete nextBucket[match];
    set({ translations: { ...translations, [messageId]: nextBucket } });
  },

  removeTranslationsForMessage: (messageId) => {
    const { translations } = get();
    const next = { ...translations };
    delete next[messageId];
    set({ translations: next });
  },

  setPending: (id, pending) => {
    const next = { ...get().pendingIds };
    if (pending) next[id] = true;
    else delete next[id];
    set({ pendingIds: next });
  },

  setStyled: (texts, signature) => {
    set({ styled: { ...get().styled, ...texts }, styledSignature: signature });
  },

  setOnline: (online) => set({ online }),

  markEvent: () => set({ lastEventAt: Date.now() }),
}));
