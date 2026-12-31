export type ThemePreference = "light" | "dark" | "system";
export type TranslationDisplay = "translated" | "original" | "both";
export type TranslationStyle = "neutral" | "formal" | "casual";
export type TextSize = "sm" | "md" | "lg";
export type BubbleDensity = "comfortable" | "compact";

export interface PersonalSettings {
  theme: ThemePreference;
  textSize: TextSize;
  density: BubbleDensity;
  showTimestamps: boolean;
  showLanguageBadges: boolean;
  showAvatars: boolean;
  translationDisplay: TranslationDisplay;
  translationStyle: TranslationStyle;
  customInstructions: string;
  geminiModel: string | null;
  keyGuideDismissed: boolean;
}

export const DEFAULT_PERSONAL_SETTINGS: PersonalSettings = {
  theme: "system",
  textSize: "md",
  density: "comfortable",
  showTimestamps: true,
  showLanguageBadges: true,
  showAvatars: true,
  translationDisplay: "translated",
  translationStyle: "neutral",
  customInstructions: "",
  geminiModel: null,
  keyGuideDismissed: false,
};

export type WriteMode = "everyone" | "owner";
export type InviteMode = "everyone" | "owner";

export interface GroupSettings {
  historyVisible: boolean;
  writeMode: WriteMode;
  inviteMode: InviteMode;
  maxMessageLength: number;
  maxMessagesPerMinute: number;
  shareOwnerKey: boolean;
  ownerKey: string | null;
}

export const DEFAULT_GROUP_SETTINGS: GroupSettings = {
  historyVisible: true,
  writeMode: "everyone",
  inviteMode: "everyone",
  maxMessageLength: 2000,
  maxMessagesPerMinute: 12,
  shareOwnerKey: false,
  ownerKey: null,
};

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Fusionne un jsonb partiel (ou douteux) avec les valeurs par défaut. */
export function normalizeGroupSettings(input: Partial<GroupSettings> | null | undefined): GroupSettings {
  const src = input ?? {};
  return {
    historyVisible: src.historyVisible !== false,
    writeMode: src.writeMode === "owner" ? "owner" : "everyone",
    inviteMode: src.inviteMode === "owner" ? "owner" : "everyone",
    maxMessageLength: clampNumber(src.maxMessageLength, 2000, 100, 4000),
    maxMessagesPerMinute: clampNumber(src.maxMessagesPerMinute, 12, 1, 60),
    shareOwnerKey: src.shareOwnerKey === true,
    ownerKey: typeof src.ownerKey === "string" && src.ownerKey.trim() ? src.ownerKey.trim() : null,
  };
}
