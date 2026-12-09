/*
 * Checks that text the model says it copied from a document really appears in
 * it. Matching ignores case, spacing, and curly-versus-straight quotes and
 * dashes, so a faithful copy still matches after OCR or reformatting.
 */

const REPLACEMENTS: [RegExp, string][] = [
  [/[‘’‚‛′`´]/g, "'"],
  [/[“”„‟″«»]/g, '"'],
  [/[‐-―−]/g, "-"],
];

export function normalizeForMatch(text: string): string {
  let normalized = text.normalize("NFKC").toLowerCase();
  for (const [pattern, replacement] of REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.replace(/\s+/g, " ").trim();
}

// Quotation marks around a quote, and punctuation the model adds at its end
// when it copies part of a longer sentence.
const LEADING = /^["'\s]+/;
const TRAILING = /["'\s.,;:!?\u2026\u3002]+$/;

/**
 * Returns the quote, trimmed, when it appears in the document; otherwise null.
 * Quotes shorter than `minLength` characters are too vague to count as proof.
 */
export function findQuote(documentText: string, quote: string, minLength = 8): string | null {
  const trimmed = quote.trim();
  const needle = normalizeForMatch(trimmed).replace(LEADING, "").replace(TRAILING, "");
  if (needle.length < minLength) return null;
  return normalizeForMatch(documentText).includes(needle) ? trimmed : null;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True when `needle` occurs in `haystack` with no digit directly before or after it. */
function includesStandalone(haystack: string, needle: string): boolean {
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
    const before = haystack[at - 1];
    const after = haystack[at + needle.length];
    if (!/\d/.test(before ?? "") && !/\d/.test(after ?? "")) return true;
  }
  return false;
}

/**
 * True when the document states the calendar date `iso` (YYYY-MM-DD) in a
 * common written or numeric form, in English or the document's language.
 * This verifies an exact date the model reported without copying the
 * document's wording, so the date is not wrongly flagged as unverified.
 */
export function documentMentionsDate(documentText: string, iso: string, languageTag?: string | null): boolean {
  const match = ISO_DATE.exec(iso);
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;

  const month = String(Number(m));
  const day = String(Number(d));
  const candidates = new Set<string>([iso]);
  for (const [mm, dd] of [[m, d], [month, day]]) {
    for (const sep of ["/", "-", "."]) {
      candidates.add(`${mm}${sep}${dd}${sep}${y}`); // US: 11/14/2026
      candidates.add(`${dd}${sep}${mm}${sep}${y}`); // most other places: 14/11/2026
    }
  }

  const locales = [...new Set([languageTag, "en"].filter((tag): tag is string => Boolean(tag) && tag !== "und"))];
  for (const locale of locales) {
    try {
      for (const options of [
        { dateStyle: "long" },
        { dateStyle: "medium" },
        { month: "long", day: "numeric" },
        { month: "short", day: "numeric" },
      ] as const) {
        candidates.add(new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date));
      }
    } catch {
      // An unknown language tag: the numeric forms still apply.
    }
  }
  // Day-first English: "14 November 2026".
  const longMonth = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(date);
  candidates.add(`${day} ${longMonth} ${y}`);
  candidates.add(`${day} ${longMonth}`);

  // Drop the dot after an abbreviated month so "Nov. 14" and "Nov 14" match.
  const undot = (value: string) => normalizeForMatch(value).replace(/(\p{L})\./gu, "$1");
  const text = undot(documentText);
  for (const candidate of candidates) {
    const needle = undot(candidate);
    if (needle && includesStandalone(text, needle)) return true;
  }
  return false;
}
