import { Download, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { LIMITS } from "@/lib/constants";
import { messageForAppError } from "@/lib/errors";
import { buildPersonalExport, buildPersonalExportText, downloadFile } from "@/lib/export";
import { useGroupStore } from "@/stores/useGroupStore";
import { useMessageStore } from "@/stores/useMessageStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useUIStore } from "@/stores/useUIStore";

export function ProfileSettings() {
  const navigate = useNavigate();
  const slug = useGroupStore((s) => s.slug);
  const group = useGroupStore((s) => s.group);
  const backend = useGroupStore((s) => s.backend);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const requestConfirm = useUIStore((s) => s.requestConfirm);
  const [nickname, setNickname] = useState(session?.displayName ?? "");
  const [masked, setMasked] = useState(!session?.displayName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNickname(session?.displayName ?? "");
    setMasked(!session?.displayName);
  }, [session?.displayName]);

  const saveName = async () => {
    if (!backend || !session) return;
    setSaving(true);
    setError(null);
    try {
      const displayName = masked ? null : nickname.trim() ? nickname.trim() : null;
      await backend.updateMember(session.memberId, { displayName });
      useSessionStore.getState().updateSession(session.slug, { displayName });
      await useGroupStore.getState().refreshMembers();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (caught) {
      setError(messageForAppError(caught));
    } finally {
      setSaving(false);
    }
  };

  const exportData = (format: "json" | "txt") => {
    if (!group || !session) return;
    const store = useMessageStore.getState();
    const me = useGroupStore.getState().members.find((m) => m.id === session.memberId) ?? null;
    const data = buildPersonalExport({
      group,
      me,
      slug: session.slug,
      messages: store.messages,
      translations: store.translations,
      settings: useSettingsStore.getState(),
      languageKey: session.languageKey,
    });
    if (format === "json") {
      downloadFile(
        `globe-chat-${session.slug.slice(0, 10)}.json`,
        JSON.stringify(data, null, 2),
        "application/json",
      );
    } else {
      downloadFile(
        `globe-chat-${session.slug.slice(0, 10)}.txt`,
        buildPersonalExportText(data),
        "text/plain;charset=utf-8",
      );
    }
  };

  const leave = () => {
    if (!session) return;
    requestConfirm({
      title: "Quitter ce groupe ?",
      body: "Ton identité locale et tes réglages pour ce groupe sont effacés de cet appareil. Tes messages restent dans le groupe, sauf si le chef les supprime.",
      confirmLabel: "Quitter le groupe",
      danger: true,
      onConfirm: () => {
        useSessionStore.getState().removeSession(session.slug);
        useGroupStore.getState().close();
        navigate("/");
      },
    });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Mon pseudo</h3>
        <input
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          disabled={masked}
          maxLength={LIMITS.maxNicknameLength}
          placeholder="Laisse vide pour rester masqué"
          className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none disabled:opacity-50"
          aria-label="Mon pseudo"
        />
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2">
          <span className="text-xs text-muted">Rester masqué dans ce groupe</span>
          <Toggle checked={masked} onChange={setMasked} label="Rester masqué" />
        </div>
        <p className="text-[11px] leading-relaxed text-muted">
          Les pseudos ne sont pas vérifiés. Ton identité (member_id) est générée sur cet appareil.
        </p>
        {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
        <Button size="sm" onClick={() => void saveName()} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
          {saved ? "Enregistré" : saving ? "Enregistrement…" : "Enregistrer le pseudo"}
        </Button>
      </section>

      <section className="space-y-3 border-t border-line pt-5">
        <h3 className="text-sm font-semibold text-ink">Exporter mes données</h3>
        <p className="text-xs leading-relaxed text-muted">
          Depuis cet appareil uniquement : tes messages, les traductions visibles et tes réglages.
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => exportData("json")}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={() => exportData("txt")}>
            <Download className="h-3.5 w-3.5" />
            Export texte
          </Button>
        </div>
      </section>

      <section className="space-y-3 border-t border-line pt-5">
        <h3 className="text-sm font-semibold text-ink">Quitter le groupe</h3>
        <Button
          variant="secondary"
          size="sm"
          className="text-red-600 hover:text-red-700 dark:text-red-400"
          onClick={leave}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Quitter et effacer mes données locales
        </Button>
      </section>
    </div>
  );
}
