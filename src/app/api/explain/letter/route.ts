import { NextResponse } from "next/server";
import { z } from "zod";
import { draftLetterFromText, LETTER_KINDS } from "@/lib/ai/draft-letter";
import { handleRouteError, parseJsonBody } from "@/lib/api/responses";
import { clientAddress, enforceRateLimit } from "@/lib/api/rate-limit";

export const maxDuration = 120;

const HOUR_MS = 60 * 60 * 1000;

const letterSchema = z.object({
  text: z.string().trim().min(20).max(200_000),
  kind: z.enum(LETTER_KINDS),
  note: z.string().trim().max(1000, "Please shorten your note.").default(""),
  today: z.iso.date().optional(),
});

/** POST /api/explain/letter drafts a reply to text the browser sends. Nothing is stored. */
export async function POST(request: Request) {
  try {
    const { text, kind, note, today } = await parseJsonBody(request, letterSchema, 1_000_000);
    enforceRateLimit(`letter:${clientAddress(request)}`, 20, HOUR_MS);
    enforceRateLimit("letter:all", 400, HOUR_MS, undefined, "ClearPath is very busy right now. Please try again later.");
    const letter = await draftLetterFromText(text, kind, note, today);
    return NextResponse.json({ letter });
  } catch (error) {
    return handleRouteError(error, "POST /api/explain/letter");
  }
}
