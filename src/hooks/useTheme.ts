import { useEffect, useState } from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { writeText } from "@/lib/storage";
import { useSettingsStore } from "@/stores/useSettingsStore";

function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Thème light / dark / system, avec anti-flash et miroir localStorage "globe_chat_theme". */
export function useTheme(): { isDark: boolean; toggle: () => void } {
  const theme = useSettingsStore((s) => s.theme);
  const set = useSettingsStore((s) => s.set);
  const [systemDark, setSystemDark] = useState<boolean>(systemPrefersDark);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const isDark = theme === "dark" || (theme === "system" && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    writeText(STORAGE_KEYS.theme, theme);
  }, [isDark, theme]);

  return { isDark, toggle: () => set("theme", isDark ? "light" : "dark") };
}
