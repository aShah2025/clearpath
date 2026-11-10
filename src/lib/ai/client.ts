import "server-only";
import { ApiError, GoogleGenAI, type GenerateContentResponse } from "@google/genai";
import { getServerEnv } from "@/lib/env";
import { AnalysisError } from "@/lib/errors";

let client: GoogleGenAI | undefined;

export function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({
      apiKey: getServerEnv().GEMINI_API_KEY,
      // Two attempts of up to 110s each stay inside the analyze route's
      // 300s maxDuration.
      httpOptions: { timeout: 110_000, retryOptions: { attempts: 2 } },
    });
  }
  return client;
}

export function getGeminiModel(): string {
  return getServerEnv().GEMINI_MODEL;
}

const BLOCKED_FINISH_REASONS = new Set([
  "SAFETY",
  "RECITATION",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "SPII",
  "IMAGE_SAFETY",
  "IMAGE_PROHIBITED_CONTENT",
]);

const BUSY_STATUSES = new Set([429, 500, 502, 503, 504]);

/** True when Gemini's safety systems stopped the prompt or the response. */
export function isBlockedResponse(response: GenerateContentResponse): boolean {
  const finishReason = response.candidates?.[0]?.finishReason;
  return Boolean(response.promptFeedback?.blockReason) || (finishReason !== undefined && BLOCKED_FINISH_REASONS.has(finishReason));
}

/** Logs a failed Gemini call without document text and returns the error to show. */
export function toGeminiError(error: unknown, label: string): AnalysisError {
  if (error instanceof ApiError) {
    if (BUSY_STATUSES.has(error.status)) {
      console.warn(`[${label}] Gemini unavailable`, { status: error.status });
      return new AnalysisError("Our reading service is busy. Please try again in a minute.");
    }
    console.error(`[${label}] Gemini API error; check GEMINI_API_KEY and GEMINI_MODEL`, { status: error.status });
    return new AnalysisError();
  }
  console.error(`[${label}] Unexpected error calling Gemini`, { name: error instanceof Error ? error.name : typeof error });
  return new AnalysisError();
}
