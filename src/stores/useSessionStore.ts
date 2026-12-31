import { create } from "zustand";
import { STORAGE_KEYS } from "@/lib/constants";
import { readJson, readText, writeJson, writeText, removeKey } from "@/lib/storage";
import type { InviteConfig } from "@/types/api";

export interface SessionRecord {
  slug: string;
  groupName: string;
  config: InviteConfig;
  memberId: string;
  displayName: string | null;
  languageLabel: string;
  languageKey: string;
  isOwner: boolean;
  joinedAt: string;
}

interface SessionState {
  apiKey: string | null;
  sessions: Record<string, SessionRecord>;
  setApiKey(value: string | null): void;
  saveSession(record: SessionRecord): void;
  updateSession(slug: string, patch: Partial<SessionRecord>): void;
  removeSession(slug: string): void;
  rekeySession(oldSlug: string, newSlug: string, patch: Partial<SessionRecord>): void;
}

function loadSessions(): Record<string, SessionRecord> {
  const data = readJson<{ sessions?: Record<string, SessionRecord> }>(STORAGE_KEYS.session, {});
  return data.sessions ?? {};
}

function persistSessions(sessions: Record<string, SessionRecord>): void {
  writeJson(STORAGE_KEYS.session, { sessions });
}

function loadApiKey(): string | null {
  const raw = readText(STORAGE_KEYS.apiKey);
  return raw && raw.trim() ? raw.trim() : null;
}

/**
 * Identité locale sans compte : member_id généré sur l'appareil.
 * La clé IA reste dans localStorage "globe_chat_api_key", jamais ailleurs.
 */
export const useSessionStore = create<SessionState>()((set, get) => ({
  apiKey: loadApiKey(),
  sessions: loadSessions(),

  setApiKey: (value) => {
    const trimmed = value?.trim() ? value.trim() : null;
    if (trimmed) writeText(STORAGE_KEYS.apiKey, trimmed);
    else removeKey(STORAGE_KEYS.apiKey);
    set({ apiKey: trimmed });
  },

  saveSession: (record) => {
    const sessions = { ...get().sessions, [record.slug]: record };
    persistSessions(sessions);
    set({ sessions });
  },

  updateSession: (slug, patch) => {
    const current = get().sessions[slug];
    if (!current) return;
    const sessions = { ...get().sessions, [slug]: { ...current, ...patch } };
    persistSessions(sessions);
    set({ sessions });
  },

  removeSession: (slug) => {
    const sessions = { ...get().sessions };
    delete sessions[slug];
    persistSessions(sessions);
    set({ sessions });
  },

  rekeySession: (oldSlug, newSlug, patch) => {
    const sessions = { ...get().sessions };
    const current = sessions[oldSlug];
    if (!current) return;
    delete sessions[oldSlug];
    sessions[newSlug] = { ...current, ...patch, slug: newSlug };
    persistSessions(sessions);
    set({ sessions });
  },
}));
