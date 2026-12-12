import type { DocumentAnalysis } from "@/lib/ai/schema";
import { findQuote } from "@/lib/ai/verify-quote";

export type KeyFact = { label: string; value: string };

/** Short values such as "$1,350" or "3B" still count as a match. */
const MIN_FACT_MATCH = 2;

/**
 * Key facts whose value appears in the document word for word. Anything the
 * model reworded, converted, or invented is dropped, so every fact shown can
 * be found on the paper itself.
 */
export function toKeyFacts(analysis: DocumentAnalysis, documentText: string): KeyFact[] {
  return analysis.key_facts.flatMap((fact) => {
    const value = findQuote(documentText, fact.value, MIN_FACT_MATCH);
    return value ? [{ label: fact.label, value }] : [];
  });
}
