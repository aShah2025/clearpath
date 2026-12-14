import "server-only";
import { randomUUID } from "node:crypto";
import { requestAnalysis, type AnalysisClient } from "@/lib/ai/analyze-document";
import { toKeyFacts } from "@/lib/ai/key-facts";
import { toNoticeFacts } from "@/lib/ai/notice-facts";
import { toActionItems } from "@/lib/ai/to-action-items";
import type { DocumentOverview, TimelineEntry } from "@/components/document/types";

export type Explanation = DocumentOverview & {
  summary: string;
  detectedLanguage: string;
  targetLanguage: string;
  items: TimelineEntry[];
};

/** Explains a document's text without storing anything. */
export async function explainText(
  rawText: string,
  targetLanguage: string,
  client?: AnalysisClient,
): Promise<Explanation> {
  const analysis = await requestAnalysis(rawText, targetLanguage, client);
  return {
    summary: analysis.summary,
    documentType: analysis.document_type || null,
    keyFacts: toKeyFacts(analysis, rawText),
    callScript: analysis.call_script || null,
    notice: toNoticeFacts(analysis),
    detectedLanguage: analysis.detected_language,
    targetLanguage,
    items: toActionItems(analysis, rawText).map((item) => ({
      ...item,
      // Random ids keep calendar events from different documents apart.
      id: randomUUID(),
      dueDate: item.dueDate?.toISOString() ?? null,
      isCompleted: false,
    })),
  };
}
