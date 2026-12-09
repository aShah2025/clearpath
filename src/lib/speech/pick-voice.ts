/*
 * Picks a speech synthesis voice for an explanation language. Browsers name
 * voices inconsistently ("zh-TW", "cmn-Hant-TW", "nb_NO", "fil-PH",
 * "iw-IL"), so each language lists the voice tags that can read it, best
 * first. A voice that can't read the script (a Gurmukhi Punjabi voice for
 * Shahmukhi text) is never chosen.
 */

type VoiceLike = { lang: string };

/** Voice tags, best first, for languages whose voices go by other tags. */
const VOICE_TAGS: Record<string, string[]> = {
  zh: ["zh-cn", "zh-hans", "cmn-hans", "zh-sg", "cmn-cn", "zh", "cmn"],
  "zh-hant": ["zh-tw", "zh-hant", "cmn-hant", "zh-hk", "zh-mo", "cmn-tw", "zh", "cmn"],
  yue: ["yue", "zh-hk", "zh-yue"],
  "pa-arab": ["pa-arab", "pa-pk"],
  pa: ["pa-guru", "pa-in", "pa"],
  no: ["nb", "no", "nn"],
  tl: ["fil", "tl"],
  he: ["he", "iw"],
  id: ["id", "in"],
  yi: ["yi", "ji"],
  prs: ["prs", "fa-af", "fa"],
};

/** Lowercase BCP 47 with hyphens; Android reports "en_US". */
function normalize(tag: string): string {
  return tag.replaceAll("_", "-").toLowerCase();
}

/** True when `voiceTag` is `wanted` or a more specific form of it. */
function matches(voiceTag: string, wanted: string): boolean {
  return voiceTag === wanted || voiceTag.startsWith(`${wanted}-`);
}

export function pickVoice<V extends VoiceLike>(voices: readonly V[], languageTag: string): V | null {
  const tag = normalize(languageTag);
  const wanted = VOICE_TAGS[tag] ?? [tag];
  for (const option of wanted) {
    const voice = voices.find((candidate) => matches(normalize(candidate.lang), option));
    if (voice) return voice;
  }
  return null;
}
