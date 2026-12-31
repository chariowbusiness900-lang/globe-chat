import { AppError } from "./errors";
import {
  mapGroup,
  mapMember,
  mapMessage,
  mapTranslation,
  type GroupBackend,
  type GroupPatch,
  type GroupRow,
  type JoinMemberInput,
  type MemberPatch,
  type MemberRow,
  type MessagePage,
  type MessageRow,
  type NewGroupInput,
  type NewTranslationInput,
  type RealtimeEvent,
  type RealtimeOp,
  type TableName,
  type TranslationRow,
} from "./backend";
import { maxTranslationLength, STORAGE_KEYS } from "./constants";
import { readJson, writeJson } from "./storage";
import { randomId } from "./utils";
import type { Group, Member } from "@/types/group";
import type { ChatMessage, Translation } from "@/types/message";
import { normalizeGroupSettings, type GroupSettings } from "@/types/settings";

export interface LocalDb {
  groups: GroupRow[];
  members: MemberRow[];
  messages: MessageRow[];
  translations: TranslationRow[];
}

const CHANNEL_NAME = "globe_chat_local";

export function loadLocalDb(): LocalDb {
  const db = readJson<Partial<LocalDb>>(STORAGE_KEYS.localDb, {});
  return {
    groups: db.groups ?? [],
    members: db.members ?? [],
    messages: db.messages ?? [],
    translations: db.translations ?? [],
  };
}

export function saveLocalDb(db: LocalDb): void {
  writeJson(STORAGE_KEYS.localDb, db);
}

let sender: BroadcastChannel | null = null;

function channelSender(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!sender) sender = new BroadcastChannel(CHANNEL_NAME);
  return sender;
}

export function broadcastLocalChange(
  table: TableName,
  op: RealtimeOp,
  record: Record<string, unknown>,
  groupId: string | null,
): void {
  const channel = channelSender();
  if (!channel) return;
  try {
    channel.postMessage({ table, op, record, group_id: groupId });
  } catch {
    /* canal fermé : ignoré */
  }
}

/**
 * Base locale de démonstration : mêmes tables, mêmes règles que la base du chef,
 * mais stockées dans le navigateur. Sert à l'aperçu sans backend et au lien démo.
 */
export class LocalBackend implements GroupBackend {
  readonly mode = "local" as const;
  private currentSlug: string;
  private currentMemberId: string | null;

  constructor(slug: string, memberId: string | null) {
    this.currentSlug = slug;
    this.currentMemberId = memberId;
  }

  get slug(): string {
    return this.currentSlug;
  }

  projectRef(): string | null {
    return null;
  }

  setSlug(slug: string): void {
    this.currentSlug = slug;
  }

  setMemberId(memberId: string | null): void {
    this.currentMemberId = memberId;
  }

  get memberId(): string | null {
    return this.currentMemberId;
  }

  async healthCheck(): Promise<"ok" | "unreachable"> {
    return "ok";
  }

  async getGroupBySlug(): Promise<Group | null> {
    const db = loadLocalDb();
    const row = db.groups.find((g) => g.slug === this.currentSlug);
    return row ? mapGroup(row) : null;
  }

  async createGroup(input: NewGroupInput): Promise<Group> {
    const db = loadLocalDb();
    if (db.groups.some((g) => g.slug === input.slug)) {
      throw new AppError("unknown", "Ce lien de groupe existe déjà.");
    }
    const row: GroupRow = {
      id: input.id ?? randomId(),
      slug: input.slug,
      name: input.name,
      description: input.description,
      settings: input.settings,
      created_at: new Date().toISOString(),
    };
    db.groups.push(row);
    saveLocalDb(db);
    broadcastLocalChange("groups", "INSERT", { ...row }, row.id);
    return mapGroup(row);
  }

  async updateGroup(groupId: string, patch: GroupPatch): Promise<Group> {
    const db = loadLocalDb();
    const row = db.groups.find((g) => g.id === groupId);
    if (!row) throw new AppError("not_found", "Groupe introuvable.");
    if (patch.slug && patch.slug !== row.slug) {
      if (db.groups.some((g) => g.slug === patch.slug)) {
        throw new AppError("unknown", "Ce lien de groupe existe déjà.");
      }
      row.slug = patch.slug;
    }
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.settings !== undefined) row.settings = patch.settings;
    saveLocalDb(db);
    broadcastLocalChange("groups", "UPDATE", { ...row }, row.id);
    return mapGroup(row);
  }

  async listMembers(groupId: string): Promise<Member[]> {
    const db = loadLocalDb();
    return db.members
      .filter((m) => m.group_id === groupId)
      .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
      .map(mapMember);
  }

  async joinMember(input: JoinMemberInput): Promise<Member> {
    const db = loadLocalDb();
    const ownerExists = db.members.some((m) => m.group_id === input.groupId && m.is_owner);
    const now = new Date().toISOString();
    const row: MemberRow = {
      id: input.id ?? randomId(),
      group_id: input.groupId,
      display_name: input.displayName,
      language_label: input.languageLabel,
      language_key: input.languageKey,
      is_owner: input.isOwner && !ownerExists,
      joined_at: now,
      last_seen_at: now,
    };
    db.members.push(row);
    saveLocalDb(db);
    broadcastLocalChange("members", "INSERT", { ...row }, row.group_id);
    return mapMember(row);
  }

  async updateMember(memberId: string, patch: MemberPatch): Promise<void> {
    const db = loadLocalDb();
    const row = db.members.find((m) => m.id === memberId);
    if (!row) return;
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.languageLabel !== undefined) row.language_label = patch.languageLabel;
    if (patch.languageKey !== undefined) row.language_key = patch.languageKey;
    if (patch.lastSeenAt !== undefined) row.last_seen_at = patch.lastSeenAt;
    saveLocalDb(db);
    broadcastLocalChange("members", "UPDATE", { ...row }, row.group_id);
  }

  async deleteMember(memberId: string): Promise<void> {
    const db = loadLocalDb();
    const row = db.members.find((m) => m.id === memberId);
    if (!row) return;
    db.members = db.members.filter((m) => m.id !== memberId);
    db.messages.forEach((message) => {
      if (message.member_id === memberId) {
        message.member_id = null;
        broadcastLocalChange("messages", "UPDATE", { ...message }, message.group_id);
      }
    });
    saveLocalDb(db);
    broadcastLocalChange("members", "DELETE", { ...row }, row.group_id);
  }

  async listMessages(groupId: string, page: MessagePage): Promise<ChatMessage[]> {
    const db = loadLocalDb();
    let rows = db.messages
      .filter((m) => m.group_id === groupId && m.deleted_at === null)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (page.before) rows = rows.filter((m) => m.created_at < page.before!);
    return rows.slice(-page.limit).map(mapMessage);
  }

  async sendMessage(input: {
    groupId: string;
    memberId: string;
    originalText: string;
  }): Promise<ChatMessage> {
    const db = loadLocalDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) throw new AppError("not_found", "Groupe introuvable.");
    const settings = normalizeGroupSettings(group.settings as Partial<GroupSettings>);
    const member = db.members.find((m) => m.id === input.memberId);
    if (!member) throw new AppError("forbidden", "Membre inconnu dans ce groupe.");
    if (settings.writeMode === "owner" && !member.is_owner) {
      throw new AppError("read_only", "Seul le chef du groupe peut écrire pour le moment.");
    }
    if (input.originalText.length > settings.maxMessageLength) {
      throw new AppError("too_long", "Ton message dépasse la longueur autorisée par le groupe.");
    }
    const oneMinuteAgo = Date.now() - 60_000;
    const recent = db.messages.filter(
      (m) => m.member_id === input.memberId && new Date(m.created_at).getTime() >= oneMinuteAgo,
    );
    if (recent.length >= settings.maxMessagesPerMinute) {
      throw new AppError(
        "rate_limited",
        "Tu écris trop vite. Patiente une minute avant de renvoyer un message.",
      );
    }
    const row: MessageRow = {
      id: randomId(),
      group_id: input.groupId,
      member_id: input.memberId,
      original_text: input.originalText,
      detected_language: null,
      created_at: new Date().toISOString(),
      deleted_at: null,
    };
    db.messages.push(row);
    saveLocalDb(db);
    broadcastLocalChange("messages", "INSERT", { ...row }, row.group_id);
    return mapMessage(row);
  }

  async softDeleteMessage(messageId: string): Promise<void> {
    const db = loadLocalDb();
    const row = db.messages.find((m) => m.id === messageId);
    if (!row) return;
    row.deleted_at = new Date().toISOString();
    saveLocalDb(db);
    broadcastLocalChange("messages", "UPDATE", { ...row }, row.group_id);
  }

  async setDetectedLanguage(messageId: string, detectedLanguage: string): Promise<void> {
    const db = loadLocalDb();
    const row = db.messages.find((m) => m.id === messageId);
    if (!row || row.detected_language) return;
    row.detected_language = detectedLanguage;
    saveLocalDb(db);
    broadcastLocalChange("messages", "UPDATE", { ...row }, row.group_id);
  }

  async listTranslations(messageIds: string[]): Promise<Translation[]> {
    if (messageIds.length === 0) return [];
    const set = new Set(messageIds);
    const db = loadLocalDb();
    return db.translations.filter((t) => set.has(t.message_id)).map(mapTranslation);
  }

  async insertTranslations(rows: NewTranslationInput[]): Promise<Translation[]> {
    if (rows.length === 0) return [];
    const db = loadLocalDb();
    const inserted: Translation[] = [];
    for (const input of rows) {
      const message = db.messages.find((m) => m.id === input.messageId);
      if (!message) continue;
      if (input.translatedText.length > maxTranslationLength(message.original_text.length)) continue;
      const exists = db.translations.some(
        (t) => t.message_id === input.messageId && t.target_language_key === input.targetLanguageKey,
      );
      if (exists) continue;
      const row: TranslationRow = {
        id: randomId(),
        message_id: input.messageId,
        target_language_key: input.targetLanguageKey,
        target_language_label: input.targetLanguageLabel,
        translated_text: input.translatedText,
        created_by_member_id: input.createdByMemberId,
        created_at: new Date().toISOString(),
      };
      db.translations.push(row);
      inserted.push(mapTranslation(row));
      broadcastLocalChange(
        "translations",
        "INSERT",
        { ...row, group_id: message.group_id },
        message.group_id,
      );
    }
    saveLocalDb(db);
    return inserted;
  }

  async deleteTranslationsForMessage(messageId: string): Promise<void> {
    const db = loadLocalDb();
    const message = db.messages.find((m) => m.id === messageId);
    const removed = db.translations.filter((t) => t.message_id === messageId);
    db.translations = db.translations.filter((t) => t.message_id !== messageId);
    saveLocalDb(db);
    removed.forEach((row) =>
      broadcastLocalChange(
        "translations",
        "DELETE",
        { ...row, group_id: message?.group_id ?? null },
        message?.group_id ?? null,
      ),
    );
  }

  subscribe(groupId: string, onEvent: (event: RealtimeEvent) => void): () => void {
    if (typeof BroadcastChannel === "undefined") return () => undefined;
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (message: MessageEvent) => {
      const payload = message.data as {
        table?: TableName;
        op?: RealtimeOp;
        record?: Record<string, unknown>;
        group_id?: string | null;
      };
      if (!payload?.table || !payload.op || !payload.record) return;
      if (payload.group_id !== groupId) return;
      onEvent({
        table: payload.table,
        op: payload.op,
        record: payload.record,
        groupId,
      });
    };
    return () => {
      channel.close();
    };
  }
}
