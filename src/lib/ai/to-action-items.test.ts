import { describe, expect, it } from "vitest";
import { countSentences, documentAnalysisSchema, isCalendarDate, type DocumentAnalysis } from "@/lib/ai/schema";
import { toActionItems } from "@/lib/ai/to-action-items";

const base: DocumentAnalysis = {
  document_type: "Eviction notice",
  notice: null,
  key_facts: [],
  call_script: "",
  summary: "Your landlord wants you to move out. You have 5 days to answer the court.",
  detected_language: "en",
  actionSteps: [
    { step: "File an answer", details: "Go to the court clerk.", priority: "HIGH", consequence_of_skipping: "You could lose the case.", source_quote: "You must file a written answer with the clerk." },
    { step: "Call legal aid", details: "Ask for free help.", priority: "MEDIUM", consequence_of_skipping: "You may miss defenses.", source_quote: "" },
  ],
  deadlines: [],
};

const DOCUMENT = `SUMMONS. You must file a written answer with the clerk within 5 days of service.
Your hearing is on November 14, 2026. A late fee applies after November 20, 2026.`;

describe("toActionItems", () => {
  it("keeps step order and uses the step's consequence when no deadline applies", () => {
    const items = toActionItems(base, DOCUMENT);
    expect(items.map((item) => item.title)).toEqual(["File an answer", "Call legal aid"]);
    expect(items[1]).toMatchObject({ dueDate: null, consequence: "You may miss defenses.", description: "Ask for free help." });
  });

  it("uses the earliest exact date and that deadline's consequence", () => {
    const items = toActionItems(
      {
        ...base,
        deadlines: [
          { date: "2026-11-20", date_text: "November 20, 2026", consequence_of_missing: "Late fee.", step_index: 0, days_from_receipt: null, business_days: false },
          { date: "2026-11-14", date_text: "November 14, 2026", consequence_of_missing: "Default judgment.", step_index: 0, days_from_receipt: null, business_days: false },
        ],
      },
      DOCUMENT,
    );
    expect(items[0].dueDate?.toISOString()).toBe("2026-11-14T00:00:00.000Z");
    expect(items[0].consequence).toBe("Default judgment.");
    expect(items[0].deadlineText).toBe("November 20, 2026\nNovember 14, 2026");
    expect(items[0].deadlineVerified).toBe(true);
    expect(items[0].relativeDays).toBeNull();
  });

  it("keeps relative deadline wording without inventing a date", () => {
    const items = toActionItems(
      {
        ...base,
        deadlines: [{ date: null, date_text: "within 5 days of service", consequence_of_missing: "You may be evicted.", step_index: 0, days_from_receipt: 5, business_days: false }],
      },
      DOCUMENT,
    );
    expect(items[0].dueDate).toBeNull();
    expect(items[0].consequence).toBe("You may be evicted.");
    expect(items[0].description).toBe("Go to the court clerk.");
    expect(items[0]).toMatchObject({ deadlineText: "within 5 days of service", deadlineVerified: true, relativeDays: 5, businessDays: false });
  });

  it("keeps only source quotes that appear in the document", () => {
    const items = toActionItems(base, DOCUMENT);
    expect(items[0].sourceQuote).toBe("You must file a written answer with the clerk.");
    expect(items[1].sourceQuote).toBeNull();

    const invented = toActionItems(
      { ...base, actionSteps: [{ ...base.actionSteps[0], source_quote: "You must pay $5,000 by Friday." }] },
      DOCUMENT,
    );
    expect(invented[0].sourceQuote).toBeNull();
  });

  it("flags deadline wording that is not in the document", () => {
    const items = toActionItems(
      {
        ...base,
        deadlines: [{ date: "2026-11-30", date_text: "November 30, 2026", consequence_of_missing: "x", step_index: 0, days_from_receipt: null, business_days: false }],
      },
      DOCUMENT,
    );
    expect(items[0].deadlineVerified).toBe(false);
    expect(items[0].dueDate?.toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });

  it("verifies an exact date the document states even when the model left out its wording", () => {
    const parsed = documentAnalysisSchema.parse({
      ...base,
      deadlines: [{ date: "2026-11-14", date_text: "", consequence_of_missing: "x", step_index: 0, days_from_receipt: null, business_days: false }],
    });
    expect(toActionItems(parsed, DOCUMENT)[0]).toMatchObject({ deadlineVerified: true, deadlineText: "2026-11-14" });
  });

  it("falls back to the step's consequence when the deadline's is empty", () => {
    const parsed = documentAnalysisSchema.parse({
      ...base,
      deadlines: [{ date: null, date_text: "within 5 days of service", consequence_of_missing: "  ", step_index: 0, days_from_receipt: 5, business_days: false }],
    });
    expect(toActionItems(parsed, DOCUMENT)[0].consequence).toBe("You could lose the case.");
  });
});

describe("documentAnalysisSchema", () => {
  it("accepts a valid analysis", () => {
    expect(documentAnalysisSchema.safeParse(base).success).toBe(true);
  });

  it("keeps a summary the sentence counter splits too eagerly", () => {
    const summary = "Your hearing is on Nov. 14 at 111 N. Hill St. Go to it.";
    const result = documentAnalysisSchema.safeParse({ ...base, summary });
    expect(result.success && result.data.summary).toBe(summary);
  });

  it("repairs cosmetic problems instead of failing", () => {
    const result = documentAnalysisSchema.safeParse({
      ...base,
      detected_language: "English",
      actionSteps: [{ ...base.actionSteps[0], step: "x".repeat(300) }],
      deadlines: [
        { date: "2026-02-30", date_text: "February 30", consequence_of_missing: "x", step_index: 0, days_from_receipt: 0, business_days: false },
        { date: null, date_text: "soon", consequence_of_missing: "x", step_index: 5, days_from_receipt: null, business_days: false },
      ],
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.detected_language).toBe("und");
    expect(result.data.actionSteps[0].step).toHaveLength(200);
    expect(result.data.deadlines).toEqual([
      { date: null, date_text: "February 30", consequence_of_missing: "x", step_index: 0, days_from_receipt: null, business_days: false },
    ]);
  });

  it("still fails when there is no summary or a step has no title", () => {
    expect(documentAnalysisSchema.safeParse({ ...base, summary: "  " }).success).toBe(false);
    expect(
      documentAnalysisSchema.safeParse({ ...base, actionSteps: [{ ...base.actionSteps[0], step: "" }] }).success,
    ).toBe(false);
  });

  it("rejects impossible calendar dates", () => {
    expect(isCalendarDate("2026-02-30")).toBe(false);
    expect(isCalendarDate("2026-11-14")).toBe(true);
    expect(isCalendarDate("Nov 14")).toBe(false);
  });

  it("counts sentences across languages", () => {
    expect(countSentences("Tiene 5 días. Llame a ayuda legal.")).toBe(2);
    expect(countSentences("")).toBe(0);
  });
});
