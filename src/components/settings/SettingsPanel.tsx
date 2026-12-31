import { Crown, KeyRound, Languages, SlidersHorizontal, Sparkles, UserRound, X } from "lucide-react";
import type { ComponentType } from "react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useGroupStore } from "@/stores/useGroupStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useUIStore, type SettingsTab } from "@/stores/useUIStore";
import { Button } from "@/components/ui/Button";
import { AppearanceSettings } from "./AppearanceSettings";
import { GroupSettings } from "./GroupSettings";
import { KeySettings } from "./KeySettings";
import { LanguageSettings } from "./LanguageSettings";
import { ProfileSettings } from "./ProfileSettings";
import { TranslationSettings } from "./TranslationSettings";

type IconComponent = ComponentType<{ className?: string }>;

const TABS: Array<{ id: SettingsTab; label: string; icon: IconComponent }> = [
  { id: "profile", label: "Profil", icon: UserRound },
  { id: "language", label: "Langue", icon: Languages },
  { id: "translation", label: "Traduction", icon: Sparkles },
  { id: "key", label: "Clé IA", icon: KeyRound },
  { id: "appearance", label: "Apparence", icon: SlidersHorizontal },
  { id: "group", label: "Groupe", icon: Crown },
];

export function SettingsPanel() {
  const open = useUIStore((s) => s.settingsOpen);
  const close = useUIStore((s) => s.closeSettings);
  const tab = useUIStore((s) => s.settingsTab);
  const setTab = useUIStore((s) => s.setSettingsTab);
  const slug = useGroupStore((s) => s.slug);
  const session = useSessionStore((s) => (slug ? s.sessions[slug] : undefined));
  const amOwner = Boolean(session?.isOwner);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const tabs = TABS.filter((item) => item.id !== "group" || amOwner);
  const activeTab = tab === "group" && !amOwner ? "profile" : tab;

  return (
    <div
      className="fixed inset-0 z-40 bg-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Réglages"
        className="animate-rise absolute right-0 top-0 flex h-full w-full flex-col border-l border-line bg-card shadow-sm sm:w-[440px]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold tracking-tight text-title">Réglages</h2>
          <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Fermer les réglages">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-3">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active ? "bg-primary text-white" : "text-muted hover:bg-soft hover:text-ink",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5">
          {activeTab === "profile" ? <ProfileSettings /> : null}
          {activeTab === "language" ? <LanguageSettings /> : null}
          {activeTab === "translation" ? <TranslationSettings /> : null}
          {activeTab === "key" ? <KeySettings /> : null}
          {activeTab === "appearance" ? <AppearanceSettings /> : null}
          {activeTab === "group" && amOwner ? <GroupSettings /> : null}
        </div>
      </aside>
    </div>
  );
}
