import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GeminiError } from "@/lib/gemini";
import { LIMITS, STORAGE_KEYS } from "@/lib/constants";
import { readJson, writeJson } from "@/lib/storage";
import {
  fillCacheForMessages,
  MissingKeyError,
  resolveKey,
  translationState,
  translateForSend,
  translateStyled,
  type TranslateEnv,
} from "@/lib/translate";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUIStore } from "@/stores/useUIStore";
import type { Member } from "@/types/group";
import type { ChatMessage } from "@/types/message";
import type { TranslationStyle } from "@/types/settings";

export interface TranslationError {
  code: string;
  message: string;
  action: "change_key" | null;
}

function errorFromGemini(error: GeminiError): TranslationError {
  if (error.code === "quota") {
    return { code: "quota", message: "Ton quota Google est dépassé.", action: "change_key" };
  }
  if (error.code === "invalid_key") {
    return {
      code: "invalid_key",
      message: "Clé invalide, vérifie ta copie sur aistudio.google.com/apikey",
      action: "change_key",
    };
  }
  if (error.code === "network") {
    return {
      code: "network",
      message: "Impossible de joindre Google. Vérifie ta connexion, la traduction réessaiera.",
      action: null,
    };
  }
  return {
    code: "bad_response",
    message: "La traduction a échoué. Réessaie dans un instant.",
    action: null,
  };
}

/** Langues distinctes présentes dans le groupe, hors langue de l'expéditeur. */
function languageTargets(members: Member[], myLanguageKey: string): Array<{ key: string; label: string }> {
  const map = new Map<string, string>();
  for (const member of members) {
    if (!member.languageKey || member.languageKey === myLanguageKey) continue;
    if (!map.has(member.languageKey)) map.set(member.languageKey, member.languageLabel);
  }
  return Array.from(map, ([key, label]) => ({ key, label }));
}

type StyledCache = Record<string, Record<string, string>>;

function readStyledCache(signature: string): Record<string, string> {
  const cache = readJson<StyledCache>(STORAGE_KEYS.styledCache, {});
  return cache[signature] ?? {};
}

function writeStyledCache(signature: string, texts: Record<string, string>): void {
  const cache = readJson<StyledCache>(STORAGE_KEYS.styledCache, {});
  const merged = { ...(cache[signature] ?? {}), ...texts };
  const keys = Object.keys(merged);
  const trimmed: Record<string, string> = {};
  keys.slice(Math.max(0, keys.length - 300)).forEach((key) => {
    trimmed[key] = merged[key];
  });
  writeJson(STORAGE_KEYS.styledCache, { ...cache, [signature]: trimmed });
}

export function useTranslation() {
  const backend = useGroupStore((s) => s.backend);
  const group = useGroupStore((s) => s.group);
  const slug = useGroupStore((s) => s.slug);
  const apiKey = useSessionStore((s) => s.apiKey);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const geminiModel = useSettingsStore((s) => s.geminiModel);
  const translationStyle = useSettingsStore((s) => s.translationStyle);
  const customInstructions = useSettingsStore((s) => s.customInstructions);
  const keyGuideDismissed = useSettingsStore((s) => s.keyGuideDismissed);
  const [error, setError] = useState<TranslationError | null>(null);

  const myKey = session?.languageKey ?? "";
  const myLabel = session?.languageLabel ?? "";
  const styleText = customInstructions.trim();
  const styledActive = translationStyle !== "neutral" || styleText.length > 0;
  const styleSignature = `${myKey}|${translationStyle}|${styleText}`;

  const env = useMemo<TranslateEnv | null>(() => {
    if (!backend || !session) return null;
    const shared = group?.settings.shareOwnerKey ? group.settings.ownerKey : null;
    return {
      backend,
      memberId: session.memberId,
      apiKey,
      ownerKey: shared,
      model: geminiModel,
    };
  }, [backend, session, apiKey, group?.settings.shareOwnerKey, group?.settings.ownerKey, geminiModel]);

  const ctxRef = useRef({ env, myKey, myLabel, styledActive, translationStyle, styleText, styleSignature });
  ctxRef.current = { env, myKey, myLabel, styledActive, translationStyle, styleText, styleSignature };

  const queueRef = useRef<string[]>([]);
  const processingRef = useRef(false);
  const askedRef = useRef(false);

  // Le cache de style local suit la signature langue + style + instructions.
  useEffect(() => {
    if (!myKey) return;
    const state = useMessageStore.getState();
    if (state.styledSignature !== styleSignature) {
      useMessageStore.setState({
        styled: readStyledCache(styleSignature),
        styledSignature: styleSignature,
      });
    }
  }, [myKey, styleSignature]);

  const maybeAskForKey = useCallback(() => {
    if (askedRef.current) return;
    if (useSettingsStore.getState().keyGuideDismissed) return;
    if (useUIStore.getState().keyGuideOpen) return;
    askedRef.current = true;
    useUIStore.getState().setKeyGuideOpen(true);
  }, []);

  const drain = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    try {
      while (queueRef.current.length > 0) {
        const ctx = ctxRef.current;
        if (!ctx.env || !ctx.myKey) {
          queueRef.current = [];
          break;
        }
        if (!resolveKey(ctx.env)) {
          queueRef.current = [];
          maybeAskForKey();
          break;
        }
        const state = useMessageStore.getState();
        const ids = queueRef.current.splice(0, LIMITS.historyBatchSize);
        const batch: ChatMessage[] = ids
          .map((id) => state.messages.find((m) => m.id === id))
          .filter((m): m is ChatMessage => Boolean(m))
          .filter((m) => translationState(m, ctx.myKey, state.translations[m.id]?.[ctx.myKey]) === "missing");
        if (batch.length === 0) continue;
        batch.forEach((m) => state.setPending(m.id, true));
        try {
          if (ctx.styledActive) {
            const outcome = await translateStyled({
              env: ctx.env,
              messages: batch,
              targetKey: ctx.myKey,
              targetLabel: ctx.myLabel,
              style: ctx.translationStyle as TranslationStyle,
              customInstructions: ctx.styleText,
            });
            const store = useMessageStore.getState();
            if (Object.keys(outcome.styled).length > 0) {
              store.setStyled(outcome.styled, ctx.styleSignature);
              writeStyledCache(ctx.styleSignature, outcome.styled);
            }
            Object.entries(outcome.detected).forEach(([id, detected]) =>
              store.updateMessageDetected(id, detected),
            );
          } else {
            const outcome = await fillCacheForMessages({
              env: ctx.env,
              messages: batch,
              targetKey: ctx.myKey,
              targetLabel: ctx.myLabel,
            });
            const store = useMessageStore.getState();
            store.applyTranslations(outcome.inserted);
            Object.entries(outcome.detected).forEach(([id, detected]) =>
              store.updateMessageDetected(id, detected),
            );
          }
        } catch (caught) {
          if (caught instanceof MissingKeyError) {
            queueRef.current = [];
            maybeAskForKey();
          } else if (caught instanceof GeminiError) {
            setError(errorFromGemini(caught));
            if (caught.code === "quota" || caught.code === "invalid_key") queueRef.current = [];
          }
        } finally {
          const store = useMessageStore.getState();
          batch.forEach((m) => store.setPending(m.id, false));
        }
      }
    } finally {
      processingRef.current = false;
    }
  }, [maybeAskForKey]);

  /** À appeler avec les ids visibles à l'écran : lots de 10, cache d'abord. */
  const ensureVisible = useCallback(
    (ids: string[]) => {
      const ctx = ctxRef.current;
      if (!ctx.env || !ctx.myKey) return;
      const state = useMessageStore.getState();
      const queued = queueRef.current;
      const fresh: string[] = [];
      for (const id of ids) {
        if (queued.includes(id) || fresh.includes(id)) continue;
        const message = state.messages.find((m) => m.id === id);
        if (!message) continue;
        if (translationState(message, ctx.myKey, state.translations[id]?.[ctx.myKey]) !== "missing") continue;
        if (ctx.styledActive && state.styled[id] !== undefined) continue;
        if (state.pendingIds[id]) continue;
        fresh.push(id);
      }
      if (fresh.length === 0) return;
      queued.push(...fresh);
      void drain();
    },
    [drain],
  );

  /** Envoi : insertion dans la base du chef, puis traduction pour les langues du groupe. */
  const sendMessage = useCallback(
    async (text: string) => {
      if (!env || !group || !session) throw new Error("Groupe indisponible.");
      const store = useMessageStore.getState();
      const message = await store.send(env.backend, {
        groupId: group.id,
        memberId: session.memberId,
        originalText: text,
      });
      const senderKey = env.apiKey?.trim();
      const targets = languageTargets(useGroupStore.getState().members, session.languageKey);
      if (targets.length === 0) return;
      if (!senderKey) {
        // Sans clé, le message part en original : la clé est proposée une seule fois ici.
        maybeAskForKey();
        return;
      }
      store.setPending(message.id, true);
      try {
        const outcome = await translateForSend({ env, message, targets });
        const latest = useMessageStore.getState();
        if (outcome.inserted.length > 0) latest.applyTranslations(outcome.inserted);
        if (outcome.detectedLanguage) latest.updateMessageDetected(message.id, outcome.detectedLanguage);
        if (outcome.failedTargets > 0) {
          setError({
            code: "bad_response",
            message:
              "La traduction a échoué pour au moins une langue. Vérifie ton modèle dans les réglages, ou réessaie.",
            action: null,
          });
        }
      } catch (caught) {
        if (caught instanceof GeminiError) setError(errorFromGemini(caught));
        else if (caught instanceof MissingKeyError) maybeAskForKey();
      } finally {
        const latest = useMessageStore.getState();
        latest.setPending(message.id, false);
        // La bulle qui vient de sortir passe tout de suite dans la file de traduction.
        if (!useMessageStore.getState().translations[message.id]) {
          ensureVisible([message.id]);
        }
      }
    },
    [env, group, session, ensureVisible, maybeAskForKey],
  );

  return { sendMessage, ensureVisible, error, clearError: () => setError(null), keyGuideDismissed };
}
