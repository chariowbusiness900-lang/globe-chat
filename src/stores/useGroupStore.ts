import { create } from "zustand";
import { AppError, messageForAppError } from "@/lib/errors";
import { createBackend } from "@/lib/createBackend";
import { generateSlug } from "@/lib/inviteLink";
import {
  mapGroup,
  mapMember,
  type GroupBackend,
  type GroupPatch,
  type GroupRow,
  type MemberRow,
  type RealtimeEvent,
} from "@/lib/backend";
import type { Group, Member } from "@/types/group";
import type { InviteConfig } from "@/types/api";
import { useSessionStore } from "./useSessionStore";

const OPEN_TIMEOUT_MS = 10_000;

/** Un projet Supabase en pause ne répond pas : on ne laisse pas l'écran en attente. */
function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new AppError("unreachable", label));
    }, OPEN_TIMEOUT_MS);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

export type GroupStatus = "idle" | "loading" | "ready" | "notfound" | "incomplete" | "unreachable" | "error";

interface GroupState {
  status: GroupStatus;
  error: string | null;
  backend: GroupBackend | null;
  config: InviteConfig | null;
  group: Group | null;
  members: Member[];
  slug: string | null;
  memberId: string | null;
  openGroup(input: { slug: string; config: InviteConfig; memberId: string | null }): Promise<void>;
  retry(): Promise<void>;
  close(): void;
  refreshMembers(): Promise<void>;
  patchGroup(patch: GroupPatch): Promise<Group | null>;
  rotateSlug(): Promise<string>;
  removeMember(memberId: string): Promise<void>;
  touchMember(): Promise<void>;
  applyMemberEvent(event: RealtimeEvent): void;
  applyGroupEvent(event: RealtimeEvent): void;
}

export const useGroupStore = create<GroupState>()((set, get) => ({
  status: "idle",
  error: null,
  backend: null,
  config: null,
  group: null,
  members: [],
  slug: null,
  memberId: null,

  openGroup: async ({ slug, config, memberId }) => {
    set({ status: "loading", error: null, config, slug, memberId, members: [] });
    const backend = createBackend(config, slug, memberId);
    set({ backend });
    try {
      const group = await withTimeout(
        backend.getGroupBySlug(),
        "Le Supabase du chef de groupe ne répond pas.",
      );
      if (!group) {
        set({ status: "notfound", group: null });
        return;
      }
      let members: Member[] = [];
      try {
        members = await withTimeout(
          backend.listMembers(group.id),
          "Le Supabase du chef de groupe ne répond pas.",
        );
      } catch {
        members = [];
      }
      set({ group, members, status: "ready" });
    } catch (error) {
      if (error instanceof AppError && error.code === "unreachable") {
        set({ status: "unreachable", error: error.message });
        return;
      }
      set({ status: "error", error: messageForAppError(error) });
    }
  },

  retry: async () => {
    const { slug, config, memberId } = get();
    if (!slug || !config) return;
    await get().openGroup({ slug, config, memberId });
  },

  close: () => {
    set({
      status: "idle",
      error: null,
      backend: null,
      config: null,
      group: null,
      members: [],
      slug: null,
      memberId: null,
    });
  },

  refreshMembers: async () => {
    const { backend, group } = get();
    if (!backend || !group) return;
    try {
      const members = await backend.listMembers(group.id);
      set({ members });
    } catch {
      /* liste conservée : le filet de sécurité réessaiera */
    }
  },

  patchGroup: async (patch) => {
    const { backend, group } = get();
    if (!backend || !group) return null;
    const updated = await backend.updateGroup(group.id, patch);
    set({ group: updated });
    return updated;
  },

  rotateSlug: async () => {
    const { backend, group, slug } = get();
    if (!backend || !group || !slug) throw new AppError("unknown", "Groupe indisponible.");
    const newSlug = generateSlug();
    const updated = await backend.updateGroup(group.id, { slug: newSlug });
    backend.setSlug(newSlug);
    set({ group: updated, slug: newSlug });
    useSessionStore.getState().rekeySession(slug, newSlug, { groupName: updated.name });
    return newSlug;
  },

  removeMember: async (memberId) => {
    const { backend, group, members } = get();
    if (!backend || !group) return;
    await backend.deleteMember(memberId);
    set({ members: members.filter((m) => m.id !== memberId) });
  },

  touchMember: async () => {
    const { backend, group, slug } = get();
    if (!backend || !group || !slug) return;
    const session = useSessionStore.getState().sessions[slug];
    if (!session?.memberId) return;
    try {
      await backend.updateMember(session.memberId, { lastSeenAt: new Date().toISOString() });
    } catch {
      /* présence non essentielle */
    }
  },

  applyMemberEvent: (event) => {
    const { group, members } = get();
    if (!group) return;
    const row = event.record as MemberRow;
    if (!row || row.group_id !== group.id) return;
    if (event.op === "DELETE") {
      set({ members: members.filter((m) => m.id !== row.id) });
      return;
    }
    const member = mapMember(row);
    const exists = members.some((m) => m.id === member.id);
    set({
      members: exists ? members.map((m) => (m.id === member.id ? member : m)) : [...members, member],
    });
  },

  applyGroupEvent: (event) => {
    const { group } = get();
    if (!group) return;
    const row = event.record as GroupRow;
    if (!row || row.id !== group.id) return;
    set({ group: mapGroup(row) });
  },
}));
