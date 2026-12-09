// 150 explanation choices. Names are based on CLDR with explicit names for
// languages, scripts, and self-names that need disambiguation.
const LANGUAGE_ROWS = [
  ["en", "English", "English"],
  ["es", "Spanish", "Español"],
  ["zh", "Chinese (Simplified)", "简体中文"],
  ["zh-Hant", "Chinese (Traditional)", "繁體中文"],
  ["vi", "Vietnamese", "Tiếng Việt"],
  ["tl", "Tagalog / Filipino", "Filipino"],
  ["ar", "Arabic", "العربية"],
  ["ko", "Korean", "한국어"],
  ["ru", "Russian", "Русский"],
  ["ht", "Haitian Creole", "Kreyòl ayisyen"],
  ["pt", "Portuguese", "Português"],
  ["pa", "Punjabi (Gurmukhi)", "ਪੰਜਾਬੀ"],
  ["pa-Arab", "Punjabi (Shahmukhi)", "پنجابی"],
  ["tr", "Turkish", "Türkçe"],
  ["hi", "Hindi", "हिन्दी"],
  ["mam", "Mam (Qyool)", "Qyool"],
  ["quc", "Kʼicheʼ", "Kʼicheʼ"],
  ["kek", "Qʼeqchiʼ", "Qʼeqchiʼ"],
  ["yue", "Cantonese", "廣東話"],
  ["af", "Afrikaans", "Afrikaans"],
  ["tw", "Akan", "Akan"],
  ["sq", "Albanian", "Shqip"],
  ["am", "Amharic", "አማርኛ"],
  ["hy", "Armenian", "Հայերեն"],
  ["as", "Assamese", "অসমীয়া"],
  ["ay", "Aymara", "Aymara"],
  ["az", "Azerbaijani", "Azərbaycan"],
  ["bm", "Bambara", "Bamanakan"],
  ["bn", "Bangla", "বাংলা"],
  ["eu", "Basque", "Euskara"],
  ["be", "Belarusian", "Беларуская"],
  ["bs", "Bosnian", "Bosanski"],
  ["bg", "Bulgarian", "Български"],
  ["my", "Burmese", "မြန်မာ"],
  ["kea", "Cape Verdean Creole", "Kabuverdianu"],
  ["ca", "Catalan", "Català"],
  ["ceb", "Cebuano", "Cebuano"],
  ["ckb", "Central Kurdish (Sorani)", "کوردیی ناوەندی"],
  ["ch", "Chamorro", "CHamoru"],
  ["chr", "Cherokee", "ᏣᎳᎩ"],
  ["cr", "Cree", "Cree"],
  ["hr", "Croatian", "Hrvatski"],
  ["cs", "Czech", "Čeština"],
  ["prs", "Dari", "دری"],
  ["nl", "Dutch", "Nederlands"],
  ["dz", "Dzongkha", "རྫོང་ཁ་"],
  ["et", "Estonian", "Eesti"],
  ["ee", "Ewe", "Eʋegbe"],
  ["fi", "Finnish", "Suomi"],
  ["fr", "French", "Français"],
  ["ff", "Fula (Fulfulde / Pulaar)", "Fulfulde"],
  ["gl", "Galician", "Galego"],
  ["lg", "Ganda", "Luganda"],
  ["cab", "Garifuna", "Garífuna"],
  ["ka", "Georgian", "Ქართული"],
  ["de", "German", "Deutsch"],
  ["el", "Greek", "Ελληνικά"],
  ["gn", "Guarani", "Guarani"],
  ["gu", "Gujarati", "ગુજરાતી"],
  ["ha", "Hausa", "Hausa"],
  ["haw", "Hawaiian", "ʻŌlelo Hawaiʻi"],
  ["he", "Hebrew", "עברית"],
  ["hil", "Hiligaynon", "Hiligaynon"],
  ["hmn", "Hmong", "Hmoob"],
  ["hu", "Hungarian", "Magyar"],
  ["is", "Icelandic", "Íslenska"],
  ["ig", "Igbo", "Igbo"],
  ["ilo", "Ilocano", "Ilokano"],
  ["id", "Indonesian", "Indonesia"],
  ["iu", "Inuktitut", "ᐃᓄᒃᑎᑐᑦ"],
  ["ga", "Irish", "Gaeilge"],
  ["it", "Italian", "Italiano"],
  ["jam", "Jamaican Patois", "Patwa"],
  ["ja", "Japanese", "日本語"],
  ["jv", "Javanese", "Jawa"],
  ["kn", "Kannada", "ಕನ್ನಡ"],
  ["cak", "Kaqchikel", "Kaqchikel"],
  ["kk", "Kazakh", "Қазақ тілі"],
  ["km", "Khmer", "ខ្មែរ"],
  ["ki", "Kikuyu", "Gĩkũyũ"],
  ["rw", "Kinyarwanda", "Ikinyarwanda"],
  ["rn", "Kirundi", "Ikirundi"],
  ["kri", "Krio", "Krio"],
  ["ky", "Kyrgyz", "Кыргызча"],
  ["lo", "Lao", "ລາວ"],
  ["lv", "Latvian", "Latviešu"],
  ["ln", "Lingala", "Lingála"],
  ["lt", "Lithuanian", "Lietuvių"],
  ["mk", "Macedonian", "Македонски"],
  ["mg", "Malagasy", "Malagasy"],
  ["ms", "Malay", "Melayu"],
  ["ml", "Malayalam", "മലയാളം"],
  ["mt", "Maltese", "Malti"],
  ["mi", "Māori", "Māori"],
  ["mr", "Marathi", "मराठी"],
  ["mh", "Marshallese", "Kajin M̧ajeļ"],
  ["mfe", "Mauritian Creole", "Kreol Morisien"],
  ["mix", "Mixtepec Mixtec", "Mixtepec Mixtec"],
  ["mn", "Mongolian", "Монгол"],
  ["nah", "Nahuatl", "Nāhuatl"],
  ["nv", "Navajo", "Diné bizaad"],
  ["ne", "Nepali", "नेपाली"],
  ["pcm", "Nigerian Pidgin", "Naijá"],
  ["no", "Norwegian", "Norsk"],
  ["ny", "Nyanja", "Nyanja"],
  ["or", "Odia", "ଓଡ଼ିଆ"],
  ["oj", "Ojibwe", "Anishinaabemowin"],
  ["om", "Oromo", "Oromoo"],
  ["pap", "Papiamento", "Papiamentu"],
  ["ps", "Pashto", "پښتو"],
  ["fa", "Persian", "فارسی"],
  ["pl", "Polish", "Polski"],
  ["qu", "Quechua", "Runasimi"],
  ["ro", "Romanian", "Română"],
  ["sm", "Samoan", "Gagana Samoa"],
  ["gd", "Scottish Gaelic", "Gàidhlig"],
  ["sr", "Serbian", "Српски"],
  ["sn", "Shona", "ChiShona"],
  ["sd", "Sindhi", "سنڌي"],
  ["si", "Sinhala", "සිංහල"],
  ["sk", "Slovak", "Slovenčina"],
  ["sl", "Slovenian", "Slovenščina"],
  ["so", "Somali", "Soomaali"],
  ["st", "Southern Sotho", "Sesotho"],
  ["su", "Sundanese", "Basa Sunda"],
  ["sw", "Swahili", "Kiswahili"],
  ["sv", "Swedish", "Svenska"],
  ["tg", "Tajik", "Тоҷикӣ"],
  ["ta", "Tamil", "தமிழ்"],
  ["te", "Telugu", "తెలుగు"],
  ["tet", "Tetum", "Tetun"],
  ["th", "Thai", "ไทย"],
  ["bo", "Tibetan", "བོད་སྐད་"],
  ["ti", "Tigrinya", "ትግርኛ"],
  ["tpi", "Tok Pisin", "Tok Pisin"],
  ["to", "Tongan", "Lea fakatonga"],
  ["tn", "Tswana", "Setswana"],
  ["tk", "Turkmen", "Türkmen dili"],
  ["uk", "Ukrainian", "Українська"],
  ["ur", "Urdu", "اردو"],
  ["ug", "Uyghur", "ئۇيغۇرچە"],
  ["uz", "Uzbek", "O‘zbek"],
  ["cy", "Welsh", "Cymraeg"],
  ["wo", "Wolof", "Wolof"],
  ["xh", "Xhosa", "IsiXhosa"],
  ["yi", "Yiddish", "ייִדיש"],
  ["yo", "Yoruba", "Èdè Yorùbá"],
  ["yua", "Yucatec Maya", "Maayatʼaan"],
  ["zap", "Zapotec", "Zapotec"],
  ["zu", "Zulu", "IsiZulu"],
] as const;

export type LanguageTag = (typeof LANGUAGE_ROWS)[number][0];
export type Language = { tag: LanguageTag; englishName: string; name: string };

export const TARGET_LANGUAGES: readonly Language[] = LANGUAGE_ROWS.map(
  ([tag, englishName, name]) => ({ tag, englishName, name }),
);
export const TARGET_LANGUAGE_TAGS = LANGUAGE_ROWS.map(([tag]) => tag) as [LanguageTag, ...LanguageTag[]];

const LANGUAGES_BY_TAG = new Map<string, Language>(TARGET_LANGUAGES.map((language) => [language.tag, language]));
const COMMON_TAGS = new Set<LanguageTag>([
  "en", "es", "zh", "zh-Hant", "vi", "tl", "ar", "pt", "ht", "pa", "pa-Arab", "ru", "ko", "tr", "hi",
  "mam", "quc", "kek", "yue",
]);
const RTL_LANGUAGES = new Set(["ar", "ckb", "fa", "he", "prs", "ps", "sd", "ug", "ur", "yi"]);
const SEARCH_ALIASES: Partial<Record<LanguageTag, string>> = {
  zh: "mandarin chinese simplified",
  "zh-Hant": "mandarin chinese traditional taiwan hong kong",
  es: "espanol castellano",
  pt: "brazil brazilian portugues",
  tl: "filipino pilipino",
  ht: "haiti creole kreyol",
  pa: "panjabi punjabi gurmukhi india",
  "pa-Arab": "panjabi punjabi shahmukhi pakistan",
  quc: "kiche quiche maya mayan",
  kek: "qeqchi kekchi maya mayan",
  mam: "qyool maya mayan",
  mix: "mixteco tu'un savi",
  yue: "cantonese hong kong",
  fa: "farsi persian",
  prs: "afghan persian dari",
  bn: "bengali bangla",
  km: "cambodian khmer",
  my: "burma myanmar",
  hmn: "hmoob hmong",
  qu: "kichwa quechua",
  he: "hebrew ivrit",
};

export const COMMON_LANGUAGES = TARGET_LANGUAGES.filter((language) => COMMON_TAGS.has(language.tag));

export function getLanguage(tag: string): Language | undefined {
  return LANGUAGES_BY_TAG.get(tag);
}

export function languageDirection(tag: string): "ltr" | "rtl" {
  return RTL_LANGUAGES.has(tag.split("-")[0]) || /-(Arab|Hebr)(-|$)/.test(tag) ? "rtl" : "ltr";
}

/** Match a device's language or script, without inferring it from location. */
export function preferredLanguage(preferences: readonly string[]): LanguageTag {
  for (const preference of preferences) {
    try {
      const { language, script, region, baseName } = new Intl.Locale(preference);
      const exact = getLanguage(baseName);
      if (exact) return exact.tag;
      if (language === "zh" && (script === "Hant" || (!script && ["TW", "HK", "MO"].includes(region ?? "")))) return "zh-Hant";
      if (language === "pa" && (script === "Arab" || (!script && region === "PK"))) return "pa-Arab";
      if (language === "fil") return "tl";
      const base = getLanguage(language);
      if (base) return base.tag;
    } catch {
      // A nonstandard browser tag is harmless; try the next preference.
    }
  }
  return "en";
}

function normalizeSearch(value: string): string {
  return value.normalize("NFKD").replace(/[\p{M}’ʼ']/gu, "").toLowerCase().trim();
}

const LANGUAGE_SEARCH = new Map(
  TARGET_LANGUAGES.map(({ tag, name, englishName }) => [
    tag, normalizeSearch(`${name} ${englishName} ${tag} ${SEARCH_ALIASES[tag] ?? ""}`),
  ]),
);

export function searchLanguages(query: string): readonly Language[] {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (!words.length) return TARGET_LANGUAGES;
  return TARGET_LANGUAGES.filter(({ tag }) => words.every((word) => LANGUAGE_SEARCH.get(tag)?.includes(word)));
}

export function languagePromptName(tag: string): string {
  const language = getLanguage(tag);
  return language ? `${language.englishName} (${language.tag})` : "English (en)";
}

/** Alias of languageDirection, for components that set `dir` on translated text. */
export const textDirection = languageDirection;

/**
 * A locale every JavaScript runtime formats the same way, so dates match on
 * the server and in the browser. Haitian Creole, for example, has no locale
 * data in most runtimes and would otherwise fall back to whatever the
 * machine uses.
 */
export function formatLocale(tag: string): string {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0 ? tag : tag === "ht" ? "fr" : "en";
  } catch {
    return "en";
  }
}
