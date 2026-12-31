import type { GroupSettings } from "./settings";

export interface Group {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  settings: GroupSettings;
  createdAt: string;
}

export interface Member {
  id: string;
  groupId: string;
  displayName: string | null;
  languageLabel: string;
  languageKey: string;
  isOwner: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export function memberDisplayName(member: Member | null | undefined): string {
  if (!member) return "Membre retiré";
  const name = member.displayName?.trim();
  return name ? name : "Membre masqué";
}
