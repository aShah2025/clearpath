import "server-only";
import {
  ApiError,
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { getAiEnv, type AiEnv } from "@/lib/env";
import { AnalysisError, AppError } from "@/lib/errors";

let client: GoogleGenAI | undefined;

/** The part of the Gemini client ClearPath uses; tests pass a fake. */
export type GeminiClient = { models: Pick<GoogleGenAI["models"], "generateContent"> };

/**
 * Per-attempt timeouts in ms. Each call makes at most two attempts: the main
 * model, then the fallback model if the first was busy or timed out. Reading
 * a photo and then explaining it must finish inside the 300s explain and
 * process routes: 2 x 55s + 2 x 85s = 280s. Questions must fit the 120s ask
 * routes: 2 x 50s = 100s.
 */
export const CALL_TIMEOUTS = { transcribe: 55_000, analyze: 85_000, ask: 50_000 } as const;

/** Gemini settings, or a clear 503 instead of a generic 500 when the key is missing. */
function aiEnv(): AiEnv {
  try {
    return getAiEnv();
  } catch (error) {
    console.error("[ai] Gemini is not configured; set GEMINI_API_KEY", error instanceof Error ? error.message : error);
    throw new AppError("Reading documents isn't set up on this server yet. Please try again later.", 503, "AI_NOT_CONFIGURED");
  }
}

export function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({
      apiKey: aiEnv().GEMINI_API_KEY,
      // No same-model retries: a busy model is usually still busy a second
      // later, so generate() retries on the fallback model instead. Each call
      // sets its own timeout (see CALL_TIMEOUTS).
      httpOptions: { timeout: CALL_TIMEOUTS.analyze },
    });
  }
  return client;
}

/** The models to try, in order, without duplicates. */
export function getGeminiModels(): string[] {
  const { GEMINI_MODEL, GEMINI_FALLBACK_MODEL } = aiEnv();
  return [...new Set([GEMINI_MODEL, GEMINI_FALLBACK_MODEL])];
}

/** True for failures another model may not have: overload, rate limit, timeout. */
function isRetryable(error: unknown): boolean {
  if (error instanceof ApiError) return BUSY_STATUSES.has(error.status);
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}

/** Pause before the last try, when every model answered "busy" right away. */
const BUSY_RETRY_DELAY_MS = 2_000;
/** A last try only fits the route time budgets when the earlier tries were this quick. */
const QUICK_FAILURE_MS = 15_000;

/** True for a "busy" status from Gemini (not a timeout). */
function isBusyStatus(error: unknown): boolean {
  return error instanceof ApiError && BUSY_STATUSES.has(error.status);
}

/**
 * Calls Gemini with the main model and, if it is overloaded or too slow, with
 * the fallback model. When every model answered "busy" within a few seconds
 * (Gemini's short overload spikes), waits briefly and tries the main model
 * once more. Slow failures are never retried a third time, so the route time
 * budgets hold.
 * Errors come back as an AnalysisError with a message safe to show the person.
 */
export async function generate(
  params: Omit<GenerateContentParameters, "model">,
  label: string,
  gemini: GeminiClient = getGeminiClient(),
): Promise<GenerateContentResponse> {
  const models = getGeminiModels();
  let lastError: unknown;
  // Only when every model answered "busy" quickly is there time for one more try.
  const startedAt = Date.now();
  let allBusy = true;
  for (const [index, model] of models.entries()) {
    try {
      return await gemini.models.generateContent({ ...params, model });
    } catch (error) {
      lastError = error;
      if (!isRetryable(error)) throw toGeminiError(error, label);
      if (!isBusyStatus(error)) allBusy = false;
      const next = models[index + 1];
      if (next) {
        console.warn(`[${label}] ${model} unavailable; trying ${next}`, {
          status: error instanceof ApiError ? error.status : (error as Error).name,
        });
      }
    }
  }
  if (allBusy && Date.now() - startedAt < QUICK_FAILURE_MS) {
    console.warn(`[${label}] all models busy; retrying ${models[0]} once`);
    await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_DELAY_MS));
    try {
      return await gemini.models.generateContent({ ...params, model: models[0] });
    } catch (error) {
      lastError = error;
    }
  }
  throw toGeminiError(lastError, label);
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
  if (isRetryable(error)) {
    console.warn(`[${label}] Gemini timed out`);
    return new AnalysisError("Our reading service is busy. Please try again in a minute.");
  }
  console.error(`[${label}] Unexpected error calling Gemini`, { name: error instanceof Error ? error.name : typeof error });
  return new AnalysisError();
}
