import { useEffect } from "react";
import {
  mapMessage,
  mapTranslation,
  type MemberRow,
  type MessageRow,
  type TranslationRow,
} from "@/lib/backend";
import { LIMITS } from "@/lib/constants";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";

/**
 * Temps réel (broadcast Supabase ou canal local) + filet de sécurité :
 * si aucun événement depuis 30 s alors que l'onglet est visible, on recharge en silence.
 */
export function useRealtimeMessages(enabled: boolean): void {
  const backend = useGroupStore((s) => s.backend);
  const groupId = useGroupStore((s) => s.group?.id ?? null);

  useEffect(() => {
    if (!enabled || !backend || !groupId) return;
    useMessageStore.getState().reset();
    void useMessageStore.getState().loadInitial(backend, groupId);

    const unsubscribe = backend.subscribe(groupId, (event) => {
      const state = useMessageStore.getState();
      state.markEvent();
      if (event.table === "messages") {
        const row = event.record as MessageRow;
        if (!row?.id || row.group_id !== groupId) return;
        if (event.op === "DELETE" || row.deleted_at) state.removeMessage(row.id);
        else state.upsertMessage(mapMessage(row));
        return;
      }
      if (event.table === "translations") {
        const row = event.record as TranslationRow;
        if (!row?.message_id) return;
        const recordGroup = (event.record as { group_id?: string | null }).group_id;
        if (recordGroup && recordGroup !== groupId) return;
        if (event.op === "DELETE") state.removeTranslation(row.message_id, row.target_language_key);
        else state.applyTranslation(mapTranslation(row));
        return;
      }
      if (event.table === "members") {
        const row = event.record as MemberRow;
        if (row?.group_id === groupId) useGroupStore.getState().applyMemberEvent(event);
        return;
      }
      if (event.table === "groups") {
        useGroupStore.getState().applyGroupEvent(event);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [enabled, backend, groupId]);

  useEffect(() => {
    const onOnline = () => {
      useMessageStore.getState().setOnline(true);
      if (backend && groupId) void useMessageStore.getState().reloadLatest(backend, groupId);
    };
    const onOffline = () => useMessageStore.getState().setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [backend, groupId]);

  useEffect(() => {
    if (!enabled || !backend || !groupId) return;
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      const state = useMessageStore.getState();
      if (Date.now() - state.lastEventAt > LIMITS.realtimeSilenceMs) {
        void state.reloadLatest(backend, groupId);
      }
    };
    const interval = window.setInterval(tick, LIMITS.safetyNetTickMs);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, backend, groupId]);

  useEffect(() => {
    if (!enabled) return;
    void useGroupStore.getState().touchMember();
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void useGroupStore.getState().refreshMembers();
      void useGroupStore.getState().touchMember();
    }, LIMITS.memberRefreshMs);
    return () => window.clearInterval(interval);
  }, [enabled]);
}
