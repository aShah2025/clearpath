import { z } from "zod";
import { DAY_COUNTS, NOTICE_KINDS } from "@/lib/legal/notice-rules";

/*
 * Contract for the document analysis Gemini returns.
 *
 * Two layers:
 * - `analysisOutputSchema` is sent to the API as the structured-output format,
 *   so the model can only produce JSON of this shape. It stays to plain
 *   types, enums and descriptions, which the format supports.
 * - `documentAnalysisSchema` re-validates the parsed result with the rules a
 *   JSON schema cannot express (sentence count, real calendar dates, step
 *   references). Nothing is saved unless it passes.
 */

export const prioritySchema = z.enum(["HIGH", "MEDIUM", "LOW"]);

const actionStepOutputSchema = z.object({
  step: z
    .string()
    .describe("Short instruction starting with a verb, under 80 characters. Example: \"File a written answer with the court\"."),
  details: z
    .string()
    .describe("One to three plain sentences on how to do this step: where to go, what to bring, who to call."),
  priority: prioritySchema.describe(
    "HIGH if missing it could cost the person their home, benefits, money, or legal rights soon. MEDIUM if important but not urgent. LOW if helpful but optional.",
  ),
  consequence_of_skipping: z
    .string()
    .describe("One plain sentence on what can happen if the person does not do this step."),
  source_quote: z
    .string()
    .describe("The exact sentence or phrase from the document this step is based on, copied character for character in the document's language. Empty string when the step is general advice the document does not state, such as contacting legal aid."),
});

const deadlineOutputSchema = z.object({
  date: z
    .string()
    .nullable()
    .describe("The deadline as YYYY-MM-DD, only when the document states an exact calendar date. Null when the deadline is relative (for example \"within 5 days\") or unclear."),
  date_text: z
    .string()
    .describe("The deadline in the document's own words, for example \"within 5 days of service\" or \"November 14, 2026\"."),
  consequence_of_missing: z
    .string()
    .describe("One plain sentence on what happens if the deadline is missed, as stated or clearly implied by the document."),
  step_index: z
    .int()
    .describe("Zero-based index into actionSteps of the step this deadline applies to."),
  days_from_receipt: z
    .int()
    .nullable()
    .describe("For a deadline counted from when the person received or was served the document (for example \"within 5 days of service\"), the number of days. Null otherwise."),
  business_days: z
    .boolean()
    .describe("True only when the document says the days are business days, court days, or exclude weekends or holidays."),
});

const keyFactOutputSchema = z.object({
  label: z
    .string()
    .describe("What the fact is, in the requested language, 1 to 4 words. Examples: \"Amount owed\", \"From\", \"Case number\", \"Hearing place\"."),
  value: z
    .string()
    .describe("The fact copied exactly as the document writes it, in the document's language: an amount, a name, a number, a place, or a time."),
});

const noticeOutputSchema = z.object({
  kind: z
    .enum(NOTICE_KINDS)
    .describe("PAY_RENT_OR_LEAVE for a landlord's notice demanding unpaid rent or possession (pay rent or quit). FIX_PROBLEM_OR_LEAVE for a notice to fix a lease violation or leave. LEAVE_NO_REASON for a notice ending a tenancy without a stated reason. COURT_PAPERS for a court summons, complaint, or hearing notice. OTHER for anything else."),
  state: z
    .string()
    .describe("Two-letter US state code of the rental property, taken from an address or court named in the document, for example \"CA\". Empty string when the document does not show the state."),
  days_given: z
    .int()
    .nullable()
    .describe("How many days the notice gives the tenant to pay or leave, as printed. Null when the notice does not state a number of days."),
  day_count: z
    .enum(DAY_COUNTS)
    .describe("BUSINESS_OR_COURT when the notice says the days exclude weekends or holidays, or are business or court days. CALENDAR when it says calendar days or counts every day. NOT_SAID otherwise."),
  amount_stated: z.boolean().describe("True when the notice states a specific amount of rent owed."),
});

export const analysisOutputSchema = z.object({
  notice: noticeOutputSchema.describe("Facts about a landlord-tenant notice, used to compare it with state law. Fill in for every document; use OTHER for documents that are not landlord notices."),
  document_type: z
    .string()
    .describe("What kind of document this is, in the requested language, 2 to 8 words. Example: \"Eviction notice: pay rent or move out\"."),
  key_facts: z
    .array(keyFactOutputSchema)
    .describe("Up to 6 facts the reader will need when they call for help: who sent it, amounts, case or reference numbers, court or office, hearing time and place. Only facts the document states."),
  call_script: z
    .string()
    .describe("What the reader can say when they call free legal aid or the office about this document: 3 to 5 short first-person sentences in the requested language, naming the document type, the key dates and amounts, and what they need help with. Do not include the reader's address."),
  summary: z
    .string()
    .describe("At most 3 short sentences at a 6th-grade reading level: what this document is, what it wants, and how urgent it is."),
  detected_language: z
    .string()
    .describe("BCP 47 code of the language the document is written in, for example \"en\" or \"es\"."),
  actionSteps: z
    .array(actionStepOutputSchema)
    .describe("What the person should do, most urgent first. Empty if the document asks nothing of them."),
  deadlines: z
    .array(deadlineOutputSchema)
    .describe("Every deadline in the document. Each one points to the action step it belongs to."),
});

export type AnalysisOutput = z.infer<typeof analysisOutputSchema>;

const UNSENT_KEYWORDS = new Set(["$schema", "minimum", "maximum"]);

/** Reduces Zod's JSON Schema to the subset Gemini documents, with nullable fields as type arrays. */
function toGeminiSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toGeminiSchema);
  if (typeof node !== "object" || node === null) return node;

  const entries = Object.entries(node).filter(([key]) => !UNSENT_KEYWORDS.has(key));
  const { anyOf, ...rest } = Object.fromEntries(entries.map(([key, value]) => [key, toGeminiSchema(value)]));
  if (!Array.isArray(anyOf)) return anyOf === undefined ? rest : { ...rest, anyOf };

  const branches = anyOf as Record<string, unknown>[];
  const nonNull = branches.filter((branch) => branch.type !== "null");
  if (branches.length === 2 && nonNull.length === 1) {
    return { ...rest, ...nonNull[0], type: [nonNull[0].type, "null"] };
  }
  return { ...rest, anyOf };
}

/** The JSON Schema sent to Gemini as the required response format. */
export const analysisResponseSchema = toGeminiSchema(z.toJSONSchema(analysisOutputSchema));

const MAX_ITEMS = 20;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const sentenceSegmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });

export function countSentences(text: string): number {
  let count = 0;
  for (const { segment } of sentenceSegmenter.segment(text)) {
    if (segment.trim()) count++;
  }
  return count;
}

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Text that must be present, cut to `max` characters rather than rejected. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .transform((value) => value.slice(0, max));

/** Text that may be empty, cut to `max` characters. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => value.slice(0, max));

/*
 * Only defects that make the result unusable fail the analysis (no summary, a
 * step with no title). Everything cosmetic is repaired instead: long text is
 * cut, impossible dates and day counts become null, and deadlines that point
 * at a missing step are dropped. A tenant should never lose a correct
 * explanation because the summary said "Nov. 14" and looked like 4 sentences.
 */
export const documentAnalysisSchema = z
  .object({
    document_type: optionalText(120).default(""),
    notice: z
      .object({
        kind: z.enum(NOTICE_KINDS).catch("OTHER"),
        state: z
          .string()
          .trim()
          .transform((value) => (/^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : "")),
        days_given: z
          .number()
          .nullable()
          .transform((value) => (value !== null && Number.isInteger(value) && value >= 1 && value <= 365 ? value : null)),
        day_count: z.enum(DAY_COUNTS).catch("NOT_SAID"),
        amount_stated: z.boolean().catch(false),
      })
      .nullable()
      .catch(null)
      .default(null),
    key_facts: z
      .array(z.object({ label: optionalText(60), value: optionalText(200) }))
      .default([])
      .transform((facts) => facts.filter((fact) => fact.label && fact.value).slice(0, 6)),
    call_script: optionalText(1200).default(""),
    summary: text(1200),
    detected_language: z
      .string()
      .trim()
      .transform((value) => (/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "und")),
    actionSteps: z
      .array(
        z.object({
          step: text(200),
          details: optionalText(1000),
          priority: prioritySchema,
          consequence_of_skipping: optionalText(500),
          source_quote: optionalText(1000),
        }),
      )
      .transform((steps) => steps.slice(0, MAX_ITEMS)),
    deadlines: z.array(
      z.object({
        date: z
          .string()
          .nullable()
          .transform((value) => (value && isCalendarDate(value.trim()) ? value.trim() : null)),
        date_text: optionalText(255),
        consequence_of_missing: optionalText(1000),
        step_index: z.int(),
        days_from_receipt: z
          .number()
          .nullable()
          .transform((value) => (value !== null && Number.isInteger(value) && value >= 1 && value <= 365 ? value : null)),
        business_days: z.boolean(),
      }),
    ),
  })
  .transform((analysis) => ({
    ...analysis,
    deadlines: analysis.deadlines
      .filter(
        (deadline) =>
          deadline.step_index >= 0 &&
          deadline.step_index < analysis.actionSteps.length &&
          (deadline.date_text || deadline.date),
      )
      .map((deadline) => ({ ...deadline, date_text: deadline.date_text || deadline.date! }))
      .slice(0, MAX_ITEMS),
  }));

export type Priority = z.infer<typeof prioritySchema>;
export type DocumentAnalysis = z.output<typeof documentAnalysisSchema>;
