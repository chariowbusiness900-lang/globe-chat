import { stripDiacritics } from "./utils";

export interface LanguageEntry {
  /** Clé de cache canonique : nom anglais normalisé. */
  key: string;
  /** Libellé affiché (français). */
  label: string;
  code: string;
  aliases: string[];
}

const RAW: Array<[string, string, string, string[]]> = [
  ["afrikaans", "Afrikaans", "af", ["afrikaans"]],
  ["albanian", "Albanais", "sq", ["albanais", "shqip"]],
  ["amharic", "Amharique", "am", ["amharique"]],
  ["arabic", "Arabe", "ar", ["arabe", "arabiya"]],
  ["armenian", "Arménien", "hy", ["armenien"]],
  ["azerbaijani", "Azéri", "az", ["azeri"]],
  ["bambara", "Bambara", "bm", ["bambara"]],
  ["basque", "Basque", "eu", ["basque", "euskara"]],
  ["belarusian", "Biélorusse", "be", ["bielorusse"]],
  ["bengali", "Bengali", "bn", ["bengali", "bangla"]],
  ["bosnian", "Bosniaque", "bs", ["bosniaque"]],
  ["bulgarian", "Bulgare", "bg", ["bulgare"]],
  ["burmese", "Birman", "my", ["birman", "myanmar"]],
  ["catalan", "Catalan", "ca", ["catalan"]],
  ["cebuano", "Cebuano", "ceb", ["cebuano"]],
  ["chinese", "Chinois", "zh", ["chinois", "mandarin", "putonghua"]],
  ["croatian", "Croate", "hr", ["croate"]],
  ["czech", "Tchèque", "cs", ["tcheque"]],
  ["danish", "Danois", "da", ["danois"]],
  ["dutch", "Néerlandais", "nl", ["neerlandais", "flamand", "vlaams"]],
  ["english", "Anglais", "en", ["anglais"]],
  ["esperanto", "Espéranto", "eo", ["esperanto"]],
  ["estonian", "Estonien", "et", ["estonien"]],
  ["ewe", "Ewé", "ee", ["ewe"]],
  ["finnish", "Finnois", "fi", ["finnois", "suomi"]],
  ["french", "Français", "fr", ["francais"]],
  ["frisian", "Frison", "fy", ["frison"]],
  ["galician", "Galicien", "gl", ["galicien"]],
  ["georgian", "Géorgien", "ka", ["georgien"]],
  ["german", "Allemand", "de", ["allemand", "deutsch"]],
  ["greek", "Grec", "el", ["grec"]],
  ["gujarati", "Gujarati", "gu", ["gujarati"]],
  ["haitian creole", "Créole haïtien", "ht", ["creole haitien", "kreyol"]],
  ["hausa", "Haoussa", "ha", ["haoussa", "hausa"]],
  ["hawaiian", "Hawaïen", "haw", ["hawaien"]],
  ["hebrew", "Hébreu", "he", ["hebreu", "ivrit"]],
  ["hindi", "Hindi", "hi", ["hindi"]],
  ["hmong", "Hmong", "hmn", ["hmong"]],
  ["hungarian", "Hongrois", "hu", ["hongrois", "magyar"]],
  ["icelandic", "Islandais", "is", ["islandais"]],
  ["igbo", "Igbo", "ig", ["igbo"]],
  ["indonesian", "Indonésien", "id", ["indonesien", "bahasa indonesia"]],
  ["irish", "Irlandais", "ga", ["irlandais", "gaeilge"]],
  ["italian", "Italien", "it", ["italien", "italiano"]],
  ["japanese", "Japonais", "ja", ["japonais", "nihongo"]],
  ["javanese", "Javanais", "jv", ["javanais"]],
  ["kannada", "Kannada", "kn", ["kannada"]],
  ["kazakh", "Kazakh", "kk", ["kazakh"]],
  ["khmer", "Khmer", "km", ["khmer", "cambodgien"]],
  ["kinyarwanda", "Kinyarwanda", "rw", ["kinyarwanda", "rwandais"]],
  ["kurdish", "Kurde", "ku", ["kurde", "kurdi"]],
  ["kyrgyz", "Kirghiz", "ky", ["kirghiz"]],
  ["lao", "Laotien", "lo", ["laotien"]],
  ["latin", "Latin", "la", ["latin"]],
  ["latvian", "Letton", "lv", ["letton"]],
  ["lingala", "Lingala", "ln", ["lingala"]],
  ["lithuanian", "Lituanien", "lt", ["lituanien"]],
  ["luxembourgish", "Luxembourgeois", "lb", ["luxembourgeois", "letzebuergesch"]],
  ["macedonian", "Macédonien", "mk", ["macedonien"]],
  ["malagasy", "Malgache", "mg", ["malgache"]],
  ["malay", "Malais", "ms", ["malais", "bahasa melayu"]],
  ["malayalam", "Malayalam", "ml", ["malayalam"]],
  ["maltese", "Maltais", "mt", ["maltais"]],
  ["maori", "Maori", "mi", ["maori"]],
  ["marathi", "Marathi", "mr", ["marathi"]],
  ["mongolian", "Mongol", "mn", ["mongol"]],
  ["nepali", "Népalais", "ne", ["nepalais"]],
  ["norwegian", "Norvégien", "no", ["norvegien", "norsk", "bokmal"]],
  ["nyanja", "Nyanja", "ny", ["nyanja", "chichewa"]],
  ["pashto", "Pachto", "ps", ["pachto", "pashto"]],
  ["persian", "Persan", "fa", ["persan", "farsi"]],
  ["polish", "Polonais", "pl", ["polonais", "polski"]],
  ["portuguese", "Portugais", "pt", ["portugais", "portugues"]],
  ["punjabi", "Pendjabi", "pa", ["pendjabi", "panjabi"]],
  ["quechua", "Quechua", "qu", ["quechua", "ketcua"]],
  ["romanian", "Roumain", "ro", ["roumain", "romana"]],
  ["russian", "Russe", "ru", ["russe", "russki"]],
  ["samoan", "Samoan", "sm", ["samoan"]],
  ["sanskrit", "Sanskrit", "sa", ["sanskrit"]],
  ["scottish gaelic", "Gaélique écossais", "gd", ["gaelique ecossais"]],
  ["serbian", "Serbe", "sr", ["serbe", "srpski"]],
  ["shona", "Shona", "sn", ["shona"]],
  ["sinhala", "Cinghalais", "si", ["cinghalais", "sinhala"]],
  ["slovak", "Slovaque", "sk", ["slovaque"]],
  ["slovenian", "Slovène", "sl", ["slovene"]],
  ["somali", "Somali", "so", ["somali"]],
  ["sotho", "Sotho du Sud", "st", ["sotho", "sesotho"]],
  ["spanish", "Espagnol", "es", ["espagnol", "castellano"]],
  ["sundanese", "Soundanais", "su", ["soundanais", "sunda"]],
  ["swahili", "Swahili", "sw", ["swahili", "kiswahili"]],
  ["swedish", "Suédois", "sv", ["suedois", "svenska"]],
  ["tajik", "Tadjik", "tg", ["tadjik"]],
  ["tamil", "Tamoul", "ta", ["tamoul", "tamil"]],
  ["tatar", "Tatar", "tt", ["tatar"]],
  ["telugu", "Télougou", "te", ["telougou", "telugu"]],
  ["thai", "Thaï", "th", ["thai"]],
  ["tibetan", "Tibétain", "bo", ["tibetain"]],
  ["tigrinya", "Tigrinya", "ti", ["tigrinya"]],
  ["tongan", "Tongien", "to", ["tongien", "faka tonga"]],
  ["turkish", "Turc", "tr", ["turc", "turkce"]],
  ["turkmen", "Turkmène", "tk", ["turkmene"]],
  ["ukrainian", "Ukrainien", "uk", ["ukrainien"]],
  ["urdu", "Ourdou", "ur", ["ourdou", "urdu"]],
  ["uzbek", "Ouzbek", "uz", ["ouzbek"]],
  ["vietnamese", "Vietnamien", "vi", ["vietnamien", "tieng viet"]],
  ["welsh", "Gallois", "cy", ["gallois", "cymraeg"]],
  ["wolof", "Wolof", "wo", ["wolof"]],
  ["xhosa", "Xhosa", "xh", ["xhosa"]],
  ["yiddish", "Yiddish", "yi", ["yiddish", "yidish"]],
  ["yoruba", "Yoruba", "yo", ["yoruba"]],
  ["zulu", "Zoulou", "zu", ["zoulou", "isizulu"]],
];

export const LANGUAGES: LanguageEntry[] = RAW.map(([key, label, code, aliases]) => ({
  key,
  label,
  code,
  aliases,
}));

/** Normalisation d'une langue libre : minuscules, sans accents, alias résolus. */
export function languageKeyOf(label: string): string {
  const normalized = stripDiacritics(label)
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return "";
  if (/^[a-z]{2,3}$/.test(normalized)) {
    const byCode = LANGUAGES.find((l) => l.code === normalized);
    if (byCode) return byCode.key;
  }
  const byAlias = LANGUAGES.find(
    (l) =>
      l.key === normalized ||
      l.aliases.includes(normalized) ||
      languageAlias(l.label) === normalized ||
      l.aliases.some((alias) => languageAlias(alias) === normalized),
  );
  return byAlias ? byAlias.key : normalized;
}

function languageAlias(value: string): string {
  return stripDiacritics(value)
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function languageLabelOf(key: string, fallback?: string): string {
  const found = LANGUAGES.find((l) => l.key === languageAlias(key));
  if (found) return found.label;
  if (fallback && fallback.trim()) return fallback.trim();
  const trimmed = key.trim();
  if (!trimmed) return "Langue inconnue";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function searchLanguages(query: string, limit = 40): LanguageEntry[] {
  const q = languageAlias(query);
  if (!q) return LANGUAGES.slice(0, limit);
  const starts: LanguageEntry[] = [];
  const contains: LanguageEntry[] = [];
  for (const lang of LANGUAGES) {
    const haystack = [lang.key, lang.label, lang.code, ...lang.aliases].map(languageAlias);
    if (haystack.some((h) => h.startsWith(q))) starts.push(lang);
    else if (haystack.some((h) => h.includes(q))) contains.push(lang);
  }
  return [...starts, ...contains].slice(0, limit);
}

export function entryForCode(code: string): LanguageEntry | null {
  return LANGUAGES.find((l) => l.code === code.toLowerCase()) ?? null;
}

/** Suggestion douce basée sur la langue du navigateur. Jamais imposée. */
export function suggestLanguageFromNavigator(): LanguageEntry | null {
  if (typeof navigator === "undefined") return null;
  const locale = navigator.languages?.[0] ?? navigator.language ?? "";
  const code = locale.split("-")[0]?.toLowerCase() ?? "";
  return code ? entryForCode(code) : null;
}

/** Vrai si deux clés désignent la même langue (gère les variantes absentes). */
export function sameLanguage(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return languageKeyOf(a) === languageKeyOf(b);
}
