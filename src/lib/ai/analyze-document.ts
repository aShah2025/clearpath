import "server-only";
import { ThinkingLevel } from "@google/genai";
import { CALL_TIMEOUTS, generate, isBlockedResponse, type GeminiClient } from "@/lib/ai/client";
import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisUserMessage } from "@/lib/ai/prompt";
import { analysisResponseSchema, documentAnalysisSchema, type DocumentAnalysis } from "@/lib/ai/schema";
import { toKeyFacts } from "@/lib/ai/key-facts";
import { toNoticeFacts } from "@/lib/ai/notice-facts";
import { toActionItems } from "@/lib/ai/to-action-items";
import {
  claimDocumentForProcessing,
  saveDocumentAnalysis,
  updateDocumentStatus,
  type DocumentDetail,
} from "@/lib/data/documents";
import { AnalysisError } from "@/lib/errors";

export type AnalysisClient = GeminiClient;

/**
 * Asks Gemini for the analysis and returns it only if it passes the strict
 * schema. Never logs document text: it is the user's private data.
 */
export async function requestAnalysis(
  rawText: string,
  targetLanguage: string,
  client?: AnalysisClient,
): Promise<DocumentAnalysis> {
  const response = await generate(
    {
      contents: buildAnalysisUserMessage(rawText, targetLanguage),
      config: {
        systemInstruction: ANALYSIS_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: analysisResponseSchema,
        // Includes thinking tokens, so it is set well above the answer's size.
        maxOutputTokens: 32000,
        // MEDIUM keeps long documents inside the time budget; the server-side
        // checks catch the mistakes extra thinking would avoid.
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        httpOptions: { timeout: CALL_TIMEOUTS.analyze },
      },
    },
    "analysis",
    client,
  );

  const finishReason = response.candidates?.[0]?.finishReason;
  if (isBlockedResponse(response)) {
    console.warn("[analysis] Response blocked", { finishReason, blockReason: response.promptFeedback?.blockReason });
    throw new AnalysisError("We can't explain this document. Please contact a local legal aid office for help.");
  }

  let parsed: unknown;
  try {
    parsed = finishReason === "STOP" ? JSON.parse(response.text ?? "") : undefined;
  } catch {
    parsed = undefined;
  }
  if (parsed === undefined) {
    console.error("[analysis] Unusable model output", { finishReason });
    throw new AnalysisError();
  }

  const result = documentAnalysisSchema.safeParse(parsed);
  if (!result.success) {
    console.error("[analysis] Output failed validation", {
      issues: result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    });
    throw new AnalysisError();
  }
  return result.data;
}

/**
 * Full pipeline for one document: claim it, analyze the text, and save the
 * summary and timeline. The document ends COMPLETED or FAILED, never stuck in
 * PROCESSING because of an error here.
 */
export async function analyzeDocument(
  userId: string,
  documentId: string,
  source: string | (() => Promise<string>),
  client?: AnalysisClient,
): Promise<DocumentDetail> {
  // Throws NotFound or Conflict before any status change or model call. A lazy
  // source (reading a file) runs only after the claim succeeds.
  const { targetLanguage } = await claimDocumentForProcessing(
    userId,
    documentId,
    typeof source === "string" ? source : undefined,
  );

  try {
    const rawText = typeof source === "string" ? source : await source();
    const analysis = await requestAnalysis(rawText, targetLanguage, client);
    return await saveDocumentAnalysis(userId, documentId, {
      rawText,
      plainSummary: analysis.summary,
      detectedLanguage: analysis.detected_language,
      documentType: analysis.document_type || null,
      keyFacts: toKeyFacts(analysis, rawText),
      callScript: analysis.call_script || null,
      notice: toNoticeFacts(analysis),
      actionItems: toActionItems(analysis, rawText),
    });
  } catch (error) {
    try {
      await updateDocumentStatus(userId, documentId, "FAILED");
    } catch (statusError) {
      console.error("[analysis] Could not mark document FAILED", { documentId, statusError });
    }
    throw error;
  }
}
