import { NextResponse } from "next/server";
import { z } from "zod";
import { draftLetter, LETTER_KINDS } from "@/lib/ai/draft-letter";
import { handleRouteError, parseJsonBody } from "@/lib/api/responses";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { requireUser } from "@/lib/auth";

export const maxDuration = 120;

const letterSchema = z.object({
  kind: z.enum(LETTER_KINDS),
  note: z.string().trim().max(1000, "Please shorten your note.").default(""),
  today: z.iso.date().optional(),
});

/** POST /api/documents/:id/letter drafts a reply to the signed-in user's own document. */
export async function POST(request: Request, ctx: RouteContext<"/api/documents/[id]/letter">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const { kind, note, today } = await parseJsonBody(request, letterSchema, 8_000);
    enforceRateLimit(`letter:${user.id}`, 20, 60 * 60 * 1000);
    const letter = await draftLetter(user.id, id, kind, note, today);
    return NextResponse.json({ letter });
  } catch (error) {
    return handleRouteError(error, "POST /api/documents/[id]/letter");
  }
}
