import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_KEYS } from "@/lib/constants";
import { writeText } from "@/lib/storage";
import { DEFAULT_PERSONAL_SETTINGS, type PersonalSettings } from "@/types/settings";

interface SettingsState extends PersonalSettings {
  set<K extends keyof PersonalSettings>(key: K, value: PersonalSettings[K]): void;
  resetSection(keys: Array<keyof PersonalSettings>): void;
  resetAll(): void;
}

function syncThemeKey(theme: PersonalSettings["theme"]): void {
  writeText(STORAGE_KEYS.theme, theme);
}

/** Réglages personnels : tout est optionnel, tout est réinitialisable. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_PERSONAL_SETTINGS,
      set: (key, value) => {
        set((state) => ({ ...state, [key]: value }) as SettingsState);
        if (key === "theme") syncThemeKey(value as PersonalSettings["theme"]);
      },
      resetSection: (keys) => {
        set((state) => {
          const next = { ...state } as SettingsState;
          for (const key of keys) {
            Object.assign(next, { [key]: DEFAULT_PERSONAL_SETTINGS[key] });
          }
          return next;
        });
        if (keys.includes("theme")) syncThemeKey(DEFAULT_PERSONAL_SETTINGS.theme);
      },
      resetAll: () => {
        set({ ...DEFAULT_PERSONAL_SETTINGS });
        syncThemeKey(DEFAULT_PERSONAL_SETTINGS.theme);
      },
    }),
    { name: STORAGE_KEYS.settings, version: 1 },
  ),
);
