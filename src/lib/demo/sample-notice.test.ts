import { describe, expect, it } from "vitest";
import { documentMentionsDate, findQuote } from "@/lib/ai/verify-quote";
import { daysUntil } from "@/lib/calendar/days-until";
import { buildSample } from "@/lib/demo/sample-notice";

describe("buildSample", () => {
  it.each(["2026-12-08", "2027-02-27", "2028-12-31"])("keeps the hearing ahead of %s", (today) => {
    const sample = buildSample(today);
    const hearing = sample.results[0].items.find((item) => item.dueDate)!;
    expect(daysUntil(hearing.dueDate!, today)).toBe(14);
    expect(sample.servedDate < today).toBe(true);
  });

  it("only quotes text that is in the notice, in every language", () => {
    const sample = buildSample("2026-12-08");
    for (const result of sample.results) {
      for (const item of result.items) {
        if (item.sourceQuote) expect(findQuote(sample.notice, item.sourceQuote)).not.toBeNull();
        if (item.deadlineText) expect(findQuote(sample.notice, item.deadlineText, 3)).not.toBeNull();
        if (item.dueDate) expect(documentMentionsDate(sample.notice, item.dueDate.slice(0, 10), "en")).toBe(true);
      }
    }
  });
});

describe("sample key facts", () => {
  it("only lists facts that appear in the sample notice", () => {
    const sample = buildSample("2026-12-08");
    for (const result of sample.results) {
      for (const fact of result.overview.keyFacts) expect(sample.notice).toContain(fact.value);
    }
  });
});
