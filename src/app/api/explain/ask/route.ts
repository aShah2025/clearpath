import { NextResponse } from "next/server";
import { z } from "zod";
import { answerFromText } from "@/lib/ai/answer-question";
import { TARGET_LANGUAGE_TAGS } from "@/lib/ai/languages";
import { handleRouteError, parseJsonBody } from "@/lib/api/responses";
import { clientAddress, enforceRateLimit } from "@/lib/api/rate-limit";

export const maxDuration = 120;

const HOUR_MS = 60 * 60 * 1000;

const askSchema = z.object({
  text: z.string().trim().min(20).max(200_000),
  targetLanguage: z.enum(TARGET_LANGUAGE_TAGS),
  question: z.string().trim().min(3, "Please type your question.").max(500, "Please shorten your question."),
});

/** POST /api/explain/ask answers a question about text the browser sends. Nothing is stored. */
export async function POST(request: Request) {
  try {
    const { text, targetLanguage, question } = await parseJsonBody(request, askSchema, 1_000_000);
    enforceRateLimit(`ask:${clientAddress(request)}`, 30, HOUR_MS);
    enforceRateLimit("ask:all", 600, HOUR_MS, undefined, "ClearPath is very busy right now. Please try again later.");
    const answer = await answerFromText(text, targetLanguage, question);
    return NextResponse.json({ answer });
  } catch (error) {
    return handleRouteError(error, "POST /api/explain/ask");
  }
}
