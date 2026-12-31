import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "./errors";
import { supabaseProjectRef } from "./inviteLink";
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
import type { Group, Member } from "@/types/group";
import type { ChatMessage, Translation } from "@/types/message";

interface PostgrestErrorLike {
  message?: string;
  code?: string;
}

function toAppError(error: PostgrestErrorLike | null | undefined): AppError {
  const message = error?.message ?? "";
  const lower = message.toLowerCase();
  if (lower.includes("rate_limited")) {
    return new AppError(
      "rate_limited",
      "Tu écris trop vite. Patiente une minute avant de renvoyer un message.",
    );
  }
  if (lower.includes("too_long")) {
    return new AppError("too_long", "Ton message dépasse la longueur autorisée par le groupe.");
  }
  if (lower.includes("read_only")) {
    return new AppError("read_only", "Seul le chef du groupe peut écrire pour le moment.");
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
    return new AppError("unreachable", "La base du chef de groupe ne répond pas.");
  }
  return new AppError("unknown", message || "La base du chef de groupe a refusé la demande.");
}

/** Client Supabase jetable, porteur des headers de capacité du lien (slug + membre). */
export function createGroupSupabaseClient(
  url: string,
  anonKey: string,
  getHeaders: () => Record<string, string>,
): SupabaseClient {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { "x-globe-client": "globe-chat" },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        const extra = getHeaders();
        Object.entries(extra).forEach(([key, value]) => {
          if (value) headers.set(key, value);
        });
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** Base du chef : le navigateur parle directement à SON Supabase, jamais à nous. */
export class SupabaseBackend implements GroupBackend {
  readonly mode = "supabase" as const;
  private readonly client: SupabaseClient;
  private readonly url: string;
  private currentSlug: string;
  private memberId: string | null;

  constructor(url: string, anonKey: string, slug: string, memberId: string | null) {
    this.url = url;
    this.currentSlug = slug;
    this.memberId = memberId;
    this.client = createGroupSupabaseClient(url, anonKey, () => ({
      "x-group-slug": this.currentSlug,
      "x-member-id": this.memberId ?? "",
    }));
  }

  get slug(): string {
    return this.currentSlug;
  }

  projectRef(): string | null {
    return supabaseProjectRef(this.url);
  }

  setSlug(slug: string): void {
    this.currentSlug = slug;
  }

  setMemberId(memberId: string | null): void {
    this.memberId = memberId;
  }

  async healthCheck(): Promise<"ok" | "unreachable"> {
    try {
      const { error } = await this.client.from("groups").select("id").limit(1);
      return error ? "unreachable" : "ok";
    } catch {
      return "unreachable";
    }
  }

  async getGroupBySlug(): Promise<Group | null> {
    const { data, error } = await this.client
      .from("groups")
      .select("*")
      .eq("slug", this.currentSlug)
      .limit(1);
    if (error) throw toAppError(error);
    const row = (data ?? [])[0] as GroupRow | undefined;
    return row ? mapGroup(row) : null;
  }

  async createGroup(input: NewGroupInput): Promise<Group> {
    const { data, error } = await this.client
      .from("groups")
      .insert({
        ...(input.id ? { id: input.id } : {}),
        slug: input.slug,
        name: input.name,
        description: input.description,
        settings: input.settings,
      })
      .select("*")
      .single();
    if (error) throw toAppError(error);
    return mapGroup(data as GroupRow);
  }

  async updateGroup(groupId: string, patch: GroupPatch): Promise<Group> {
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.settings !== undefined) payload.settings = patch.settings;
    if (patch.slug !== undefined) payload.slug = patch.slug;
    const { data, error } = await this.client
      .from("groups")
      .update(payload)
      .eq("id", groupId)
      .select("*")
      .single();
    if (error) throw toAppError(error);
    return mapGroup(data as GroupRow);
  }

  async listMembers(groupId: string): Promise<Member[]> {
    const { data, error } = await this.client
      .from("members")
      .select("*")
      .eq("group_id", groupId)
      .order("joined_at", { ascending: true });
    if (error) throw toAppError(error);
    return ((data ?? []) as MemberRow[]).map(mapMember);
  }

  async joinMember(input: JoinMemberInput): Promise<Member> {
    const { data, error } = await this.client
      .from("members")
      .insert({
        ...(input.id ? { id: input.id } : {}),
        group_id: input.groupId,
        display_name: input.displayName,
        language_label: input.languageLabel,
        language_key: input.languageKey,
        is_owner: input.isOwner,
      })
      .select("*")
      .single();
    if (error) throw toAppError(error);
    return mapMember(data as MemberRow);
  }

  async updateMember(memberId: string, patch: MemberPatch): Promise<void> {
    const payload: Record<string, unknown> = {};
    if (patch.displayName !== undefined) payload.display_name = patch.displayName;
    if (patch.languageLabel !== undefined) payload.language_label = patch.languageLabel;
    if (patch.languageKey !== undefined) payload.language_key = patch.languageKey;
    if (patch.lastSeenAt !== undefined) payload.last_seen_at = patch.lastSeenAt;
    const { error } = await this.client.from("members").update(payload).eq("id", memberId);
    if (error) throw toAppError(error);
  }

  async deleteMember(memberId: string): Promise<void> {
    const { error } = await this.client.from("members").delete().eq("id", memberId);
    if (error) throw toAppError(error);
  }

  async listMessages(groupId: string, page: MessagePage): Promise<ChatMessage[]> {
    let query = this.client
      .from("messages")
      .select("*")
      .eq("group_id", groupId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(page.limit);
    if (page.before) query = query.lt("created_at", page.before);
    const { data, error } = await query;
    if (error) throw toAppError(error);
    return ((data ?? []) as MessageRow[]).map(mapMessage).reverse();
  }

  async sendMessage(input: {
    groupId: string;
    memberId: string;
    originalText: string;
  }): Promise<ChatMessage> {
    const { data, error } = await this.client
      .from("messages")
      .insert({
        group_id: input.groupId,
        member_id: input.memberId,
        original_text: input.originalText,
      })
      .select("*")
      .single();
    if (error) throw toAppError(error);
    return mapMessage(data as MessageRow);
  }

  async softDeleteMessage(messageId: string): Promise<void> {
    const { error } = await this.client
      .from("messages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", messageId);
    if (error) throw toAppError(error);
  }

  async setDetectedLanguage(messageId: string, detectedLanguage: string): Promise<void> {
    const { error } = await this.client
      .from("messages")
      .update({ detected_language: detectedLanguage })
      .eq("id", messageId)
      .is("detected_language", null);
    if (error) throw toAppError(error);
  }

  async listTranslations(messageIds: string[]): Promise<Translation[]> {
    if (messageIds.length === 0) return [];
    const { data, error } = await this.client.from("translations").select("*").in("message_id", messageIds);
    if (error) throw toAppError(error);
    return ((data ?? []) as TranslationRow[]).map(mapTranslation);
  }

  async insertTranslations(rows: NewTranslationInput[]): Promise<Translation[]> {
    if (rows.length === 0) return [];
    const payload = rows.map((row) => ({
      message_id: row.messageId,
      target_language_key: row.targetLanguageKey,
      target_language_label: row.targetLanguageLabel,
      translated_text: row.translatedText,
      created_by_member_id: row.createdByMemberId,
    }));
    const { data, error } = await this.client
      .from("translations")
      .upsert(payload, { onConflict: "message_id,target_language_key", ignoreDuplicates: true })
      .select("*");
    if (error) throw toAppError(error);
    return ((data ?? []) as TranslationRow[]).map(mapTranslation);
  }

  async deleteTranslationsForMessage(messageId: string): Promise<void> {
    const { error } = await this.client.from("translations").delete().eq("message_id", messageId);
    if (error) throw toAppError(error);
  }

  subscribe(groupId: string, onEvent: (event: RealtimeEvent) => void): () => void {
    const channel = this.client.channel(`group:${groupId}`, {
      config: { broadcast: { self: false } },
    });
    channel.on("broadcast", { event: "change" }, (message) => {
      const payload = (message as { payload?: unknown }).payload;
      if (typeof payload !== "object" || payload === null) return;
      const { table, op, record } = payload as {
        table?: TableName;
        op?: RealtimeOp;
        record?: unknown;
      };
      if (!table || !op || typeof record !== "object" || record === null) return;
      onEvent({
        table,
        op,
        record: record as RealtimeEvent["record"],
        groupId: (record as { group_id?: string }).group_id ?? groupId,
      });
    });
    channel.subscribe();
    return () => {
      void this.client.removeChannel(channel);
    };
  }
}
