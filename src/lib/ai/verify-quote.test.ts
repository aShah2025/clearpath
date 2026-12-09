import { describe, expect, it } from "vitest";
import { documentMentionsDate, findQuote, normalizeForMatch } from "@/lib/ai/verify-quote";

const NOTICE = `FIVE-DAY NOTICE
Within  FIVE (5) DAYS of service you must pay the “past due” rent —
or vacate the premises.`;

describe("findQuote", () => {
  it("matches across line breaks, case, and curly quotes and dashes", () => {
    expect(findQuote(NOTICE, 'within five (5) days of service you must pay the "past due" rent - or vacate')).not.toBeNull();
  });

  it("strips wrapping quotation marks", () => {
    expect(findQuote(NOTICE, "“or vacate the premises.”")).toBe("“or vacate the premises.”");
  });

  it("rejects text that is not in the document", () => {
    expect(findQuote(NOTICE, "you must pay $5,000 by Friday")).toBeNull();
  });

  it("rejects quotes too short to prove anything", () => {
    expect(findQuote(NOTICE, "rent")).toBeNull();
    expect(findQuote(NOTICE, "")).toBeNull();
    expect(findQuote(NOTICE, "FIVE", 3)).toBe("FIVE");
  });

  it("normalizes full-width characters", () => {
    expect(normalizeForMatch("ＦＩＶＥ  days")).toBe("five days");
  });
});

describe("documentMentionsDate", () => {
  it.each([
    ["Your hearing is on November 14, 2026.", "en"],
    ["Hearing: Nov. 14, 2026 at 9am", "en"],
    ["Hearing date 11/14/2026", "en"],
    ["Hearing date 14.11.2026", "de"],
    ["La audiencia es el 14 de noviembre de 2026.", "es"],
    ["Court date: 14 November 2026", "en"],
    ["Ref 2026-11-14", "en"],
  ])("finds the date in %j", (text, language) => {
    expect(documentMentionsDate(text, "2026-11-14", language)).toBe(true);
  });

  it("does not match a different date or a longer number", () => {
    expect(documentMentionsDate("Hearing on November 15, 2026", "2026-11-14", "en")).toBe(false);
    expect(documentMentionsDate("Case 111/14/20267", "2026-11-14", "en")).toBe(false);
    expect(documentMentionsDate("Due 1/4/2026", "2026-11-04", "en")).toBe(false);
  });

  it("rejects malformed input", () => {
    expect(documentMentionsDate("anything", "Nov 14", "en")).toBe(false);
    expect(documentMentionsDate("November 14, 2026", "2026-11-14", "not a tag!")).toBe(true);
  });
});
