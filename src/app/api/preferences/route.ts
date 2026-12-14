import { NextResponse } from "next/server";
import { handleRouteError, parseJsonBody } from "@/lib/api/responses";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { requireUser } from "@/lib/auth";
import { getPreferences, savePreferences } from "@/lib/data/preferences";
import { preferencesSchema } from "@/lib/preferences/schema";

/** GET /api/preferences returns the signed-in user's own settings. */
export async function GET() {
  try {
    const user = await requireUser();
    const preferences = await getPreferences(user.id);
    return NextResponse.json({ preferences }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return handleRouteError(error, "GET /api/preferences");
  }
}

/** PUT /api/preferences replaces the signed-in user's own settings. */
export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const body = await parseJsonBody(request, preferencesSchema.strict(), 4_000);
    enforceRateLimit(`preferences:${user.id}`, 60, 60 * 60 * 1000);
    const preferences = await savePreferences(user.id, body);
    return NextResponse.json({ preferences });
  } catch (error) {
    return handleRouteError(error, "PUT /api/preferences");
  }
}
