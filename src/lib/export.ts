import type { Group, Member } from "@/types/group";
import type { ChatMessage, Translation } from "@/types/message";
import type { PersonalSettings } from "@/types/settings";

export interface PersonalExport {
  exportedAt: string;
  application: string;
  session: {
    slug: string;
    groupName: string;
    memberId: string | null;
    displayName: string | null;
    languageLabel: string;
  };
  settings: PersonalSettings;
  messages: Array<{
    id: string;
    createdAt: string;
    original: string;
    detectedLanguage: string | null;
    translations: Record<string, string>;
    mine: boolean;
    myLanguage: string;
  }>;
}

export function buildPersonalExport(params: {
  group: Group;
  me: Member | null;
  slug: string;
  messages: ChatMessage[];
  translations: Record<string, Record<string, Translation>>;
  settings: PersonalSettings;
  languageKey: string;
}): PersonalExport {
  const { group, me, slug, messages, translations, settings, languageKey } = params;
  return {
    exportedAt: new Date().toISOString(),
    application: "Globe Chat",
    session: {
      slug,
      groupName: group.name,
      memberId: me?.id ?? null,
      displayName: me?.displayName ?? null,
      languageLabel: me?.languageLabel ?? "",
    },
    settings,
    messages: messages.map((message) => {
      const perMessage = translations[message.id] ?? {};
      const map: Record<string, string> = {};
      Object.values(perMessage).forEach((translation) => {
        map[translation.targetLanguageKey] = translation.translatedText;
      });
      return {
        id: message.id,
        createdAt: message.createdAt,
        original: message.originalText,
        detectedLanguage: message.detectedLanguage,
        translations: map,
        mine: message.memberId === me?.id,
        myLanguage: languageKey,
      };
    }),
  };
}

export function buildPersonalExportText(data: PersonalExport): string {
  const lines: string[] = [];
  lines.push("Globe Chat — export personnel");
  lines.push(`Groupe : ${data.session.groupName}`);
  lines.push(`Langue : ${data.session.languageLabel}`);
  lines.push(`Exporté le : ${new Date(data.exportedAt).toLocaleString("fr-FR")}`);
  lines.push("");
  for (const message of data.messages) {
    lines.push(`[${new Date(message.createdAt).toLocaleString("fr-FR")}]${message.mine ? " (moi)" : ""}`);
    lines.push(message.original);
    for (const [lang, text] of Object.entries(message.translations)) {
      lines.push(`  → ${lang} : ${text}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
