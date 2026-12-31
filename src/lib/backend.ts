import type { Group, Member } from "@/types/group";
import type { ChatMessage, Translation } from "@/types/message";
import { normalizeGroupSettings, type GroupSettings } from "@/types/settings";

export type BackendMode = "supabase" | "local";
export type TableName = "groups" | "members" | "messages" | "translations";
export type RealtimeOp = "INSERT" | "UPDATE" | "DELETE";

/** Lignes telles que stockées dans la base du chef (snake_case). */
export interface GroupRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  settings: unknown;
  created_at: string;
}

export interface MemberRow {
  id: string;
  group_id: string;
  display_name: string | null;
  language_label: string;
  language_key: string;
  is_owner: boolean;
  joined_at: string;
  last_seen_at: string;
}

export interface MessageRow {
  id: string;
  group_id: string;
  member_id: string | null;
  original_text: string;
  detected_language: string | null;
  created_at: string;
  deleted_at: string | null;
}

export interface TranslationRow {
  id: string;
  message_id: string;
  target_language_key: string;
  target_language_label: string;
  translated_text: string;
  created_by_member_id: string | null;
  created_at: string;
}

export type RowLike = GroupRow | MemberRow | MessageRow | TranslationRow | Record<string, unknown>;

export function mapGroup(row: GroupRow): Group {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    settings: normalizeGroupSettings(
      typeof row.settings === "object" && row.settings !== null
        ? (row.settings as Partial<GroupSettings>)
        : undefined,
    ),
    createdAt: row.created_at,
  };
}

export function mapMember(row: MemberRow): Member {
  return {
    id: row.id,
    groupId: row.group_id,
    displayName: row.display_name,
    languageLabel: row.language_label,
    languageKey: row.language_key,
    isOwner: row.is_owner === true,
    joinedAt: row.joined_at,
    lastSeenAt: row.last_seen_at,
  };
}

export function mapMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    groupId: row.group_id,
    memberId: row.member_id,
    originalText: row.original_text,
    detectedLanguage: row.detected_language,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  };
}

export function mapTranslation(row: TranslationRow): Translation {
  return {
    id: row.id,
    messageId: row.message_id,
    targetLanguageKey: row.target_language_key,
    targetLanguageLabel: row.target_language_label,
    translatedText: row.translated_text,
    createdByMemberId: row.created_by_member_id,
    createdAt: row.created_at,
  };
}

export interface NewGroupInput {
  id?: string;
  slug: string;
  name: string;
  description: string | null;
  settings: GroupSettings;
}

export interface GroupPatch {
  name?: string;
  description?: string | null;
  settings?: GroupSettings;
  slug?: string;
}

export interface JoinMemberInput {
  id?: string;
  groupId: string;
  displayName: string | null;
  languageLabel: string;
  languageKey: string;
  isOwner: boolean;
}

export interface MemberPatch {
  displayName?: string | null;
  languageLabel?: string;
  languageKey?: string;
  lastSeenAt?: string;
}

export interface NewTranslationInput {
  messageId: string;
  targetLanguageKey: string;
  targetLanguageLabel: string;
  translatedText: string;
  createdByMemberId: string | null;
}

export interface MessagePage {
  before?: string;
  limit: number;
}

export interface RealtimeEvent {
  table: TableName;
  op: RealtimeOp;
  record: RowLike;
  groupId: string | null;
}

/**
 * Contrat commun aux deux bases : le Supabase du chef (production)
 * et la base locale de démonstration (aperçu sans backend).
 */
export interface GroupBackend {
  readonly mode: BackendMode;
  readonly slug: string;
  /** Référence du projet Supabase, pour le lien "réveiller le projet". */
  projectRef(): string | null;
  setSlug(slug: string): void;
  setMemberId(memberId: string | null): void;
  healthCheck(): Promise<"ok" | "unreachable">;
  getGroupBySlug(): Promise<Group | null>;
  createGroup(input: NewGroupInput): Promise<Group>;
  updateGroup(groupId: string, patch: GroupPatch): Promise<Group>;
  listMembers(groupId: string): Promise<Member[]>;
  joinMember(input: JoinMemberInput): Promise<Member>;
  updateMember(memberId: string, patch: MemberPatch): Promise<void>;
  deleteMember(memberId: string): Promise<void>;
  listMessages(groupId: string, page: MessagePage): Promise<ChatMessage[]>;
  sendMessage(input: { groupId: string; memberId: string; originalText: string }): Promise<ChatMessage>;
  softDeleteMessage(messageId: string): Promise<void>;
  setDetectedLanguage(messageId: string, detectedLanguage: string): Promise<void>;
  listTranslations(messageIds: string[]): Promise<Translation[]>;
  /** Insertion seule : "première traduction gagne" (ON CONFLICT DO NOTHING). */
  insertTranslations(rows: NewTranslationInput[]): Promise<Translation[]>;
  deleteTranslationsForMessage(messageId: string): Promise<void>;
  subscribe(groupId: string, onEvent: (event: RealtimeEvent) => void): () => void;
}
