import type { ActionItemInput } from "@/lib/data/documents";
import type { DocumentAnalysis } from "@/lib/ai/schema";
import { documentMentionsDate, findQuote } from "@/lib/ai/verify-quote";

/** Deadline wording is often short ("5 days"), so a shorter match still counts. */
const MIN_DEADLINE_MATCH = 3;

/**
 * Turns the model's steps and deadlines into timeline rows. Each step becomes
 * one ActionItem; the deadlines pointing at it supply its due date, its
 * deadline wording, and its consequence. When a step has several deadlines,
 * the earliest exact date wins and every deadline's wording is kept.
 *
 * Nothing the model claims to have copied is trusted: each source quote and
 * each deadline's wording is checked against `documentText`. Unverified
 * quotes are dropped, and unverified deadline wording is flagged so the
 * person checks the date on the paper.
 *
 * Exact dates are stored as midnight UTC and must be displayed in UTC, so a
 * notice's "November 14" never shifts a day in the reader's time zone.
 */
export function toActionItems(analysis: DocumentAnalysis, documentText: string): ActionItemInput[] {
  return analysis.actionSteps.map((step, index) => {
    const deadlines = analysis.deadlines.filter((deadline) => deadline.step_index === index);

    const exactDates = deadlines
      .map((deadline) => deadline.date)
      .filter((date): date is string => date !== null)
      .sort();
    const dueDate = exactDates.length > 0 ? new Date(`${exactDates[0]}T00:00:00Z`) : null;

    // Prefer the deadline's consequence: it comes from the document itself.
    // `||`, not `??`: the model may send an empty string.
    const primary =
      deadlines.find((deadline) => deadline.date === exactDates[0]) ?? deadlines[0] ?? null;
    const consequence = primary?.consequence_of_missing || step.consequence_of_skipping;

    // Kept even when the step also has an exact date: "answer within 5 days"
    // can fall before a hearing date on the same step, and the reader must
    // see whichever comes first.
    const relative = deadlines.find((deadline) => deadline.days_from_receipt !== null) ?? null;

    return {
      title: step.step,
      description: step.details,
      dueDate,
      consequence,
      priority: step.priority,
      sourceQuote: findQuote(documentText, step.source_quote),
      deadlineText: deadlines.length > 0 ? deadlines.map((deadline) => deadline.date_text).join("\n") : null,
      // Verified when the wording is in the document, or when the model left
      // the wording out but the exact date it gave is written there.
      deadlineVerified: deadlines.every(
        (deadline) =>
          findQuote(documentText, deadline.date_text, MIN_DEADLINE_MATCH) !== null ||
          (deadline.date !== null && documentMentionsDate(documentText, deadline.date, analysis.detected_language)),
      ),
      relativeDays: relative?.days_from_receipt ?? null,
      businessDays: relative?.business_days ?? false,
    };
  });
}
