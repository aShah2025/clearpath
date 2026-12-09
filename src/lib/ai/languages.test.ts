import { describe, expect, it } from "vitest";
import { COMMON_LANGUAGES, languageDirection, languagePromptName, preferredLanguage, searchLanguages, TARGET_LANGUAGES } from "@/lib/ai/languages";

describe("explanation languages", () => {
  it("offers 150 distinct, valid language tags and keeps the original choices", () => {
    const tags = TARGET_LANGUAGES.map(({ tag }) => tag);
    expect(Intl.getCanonicalLocales(tags)).toHaveLength(150);
    expect(tags).toEqual(expect.arrayContaining(["en", "es", "zh", "vi", "tl", "ar", "ko", "ru", "ht", "pt", "fr", "hi"]));
  });

  it.each([
    ["tieng viet", "vi"], ["繁體中文", "zh-Hant"], ["Filipino", "tl"], ["Kiche", "quc"],
    ["Qyool", "mam"], ["Kekchi", "kek"], ["Shahmukhi", "pa-Arab"], ["ខ្មែរ", "km"],
  ])("finds %s by native name or a familiar spelling", (query, tag) => {
    expect(searchLanguages(query).map((language) => language.tag)).toContain(tag);
  });

  it("respects script preferences and falls through unsupported device locales", () => {
    expect(preferredLanguage(["unsupported_locale", "zh-TW", "en-US"])).toBe("zh-Hant");
    expect(preferredLanguage(["zh-Hans-TW"])).toBe("zh");
    expect(preferredLanguage(["pa-PK"])).toBe("pa-Arab");
    expect(preferredLanguage(["pa-Guru-PK"])).toBe("pa");
    expect(preferredLanguage(["fil-PH"])).toBe("tl");
    expect(languageDirection("pa-Arab")).toBe("rtl");
    expect(languageDirection("pa")).toBe("ltr");
  });

  it("offers Indigenous languages directly and identifies the selected script to Gemini", () => {
    expect(COMMON_LANGUAGES.map(({ tag }) => tag)).toEqual(expect.arrayContaining(["mam", "quc", "kek"]));
    expect(languagePromptName("zh-Hant")).toBe("Chinese (Traditional) (zh-Hant)");
    expect(languagePromptName("pa-Arab")).toBe("Punjabi (Shahmukhi) (pa-Arab)");
  });
});
