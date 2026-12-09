import { NextResponse } from "next/server";
import { z } from "zod";
import { explainText } from "@/lib/ai/explain-text";
import { TARGET_LANGUAGE_TAGS } from "@/lib/ai/languages";
import { transcribeFile } from "@/lib/ai/read-file";
import { handleRouteError } from "@/lib/api/responses";
import { clientAddress, enforceRateLimit } from "@/lib/api/rate-limit";
import { AppError } from "@/lib/errors";
import { detectFileType, MAX_UPLOAD_REQUEST_BYTES } from "@/lib/storage/file-types";

// Reading a photo and explaining it are two model calls.
export const maxDuration = 300;

const HOUR_MS = 60 * 60 * 1000;

const fieldsSchema = z.object({
  targetLanguage: z.enum(TARGET_LANGUAGE_TAGS),
  text: z
    .string()
    .trim()
    .min(20, "Please paste more of the document.")
    .max(200_000, "This text is too long. Please paste the main pages only.")
    .optional(),
});

function badFile(message: string): AppError {
  return new AppError(message, 400, "INVALID_FILE");
}

/**
 * POST /api/explain: multipart form with `targetLanguage` and either `file`
 * or `text`. Works without an account and stores nothing: the explanation and
 * the document's text go back to the browser only.
 */
export async function POST(request: Request) {
  try {
    // Browsers always send Content-Length with a form. Requiring it stops a
    // chunked upload of unknown size from being read into memory.
    if (!request.headers.get("content-length")) {
      throw new AppError("Please send the document from the ClearPath page.", 411, "LENGTH_REQUIRED");
    }
    if (Number(request.headers.get("content-length")) > MAX_UPLOAD_REQUEST_BYTES) {
      throw new AppError("This file is too large. Please use a smaller photo or PDF.", 413, "PAYLOAD_TOO_LARGE");
    }
    enforceRateLimit(`explain:${clientAddress(request)}`, 10, HOUR_MS, undefined,
      "You've explained a lot of documents this hour. Please try again later.");
    enforceRateLimit("explain:all", 300, HOUR_MS, undefined, "ClearPath is very busy right now. Please try again later.");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw badFile("Please add a photo, a PDF, or some text.");
    }
    const textField = form.get("text");
    const { targetLanguage, text } = fieldsSchema.parse({
      targetLanguage: form.get("targetLanguage"),
      text: typeof textField === "string" && textField.trim() ? textField : undefined,
    });

    let rawText = text;
    if (!rawText) {
      const upload = form.get("file");
      if (!(upload instanceof File) || upload.size === 0) throw badFile("Please add a photo, a PDF, or some text.");
      const bytes = new Uint8Array(await upload.arrayBuffer());
      const type = detectFileType(bytes);
      if (!type) throw badFile("Please use a JPG, PNG, or WebP photo, or a PDF.");
      if (bytes.length > type.maxBytes) {
        throw new AppError("This file is too large. Please use a photo or a PDF under 4 MB.", 413, "PAYLOAD_TOO_LARGE");
      }
      rawText = await transcribeFile(bytes, type);
    }

    const explanation = await explainText(rawText, targetLanguage);
    return NextResponse.json({ explanation: { ...explanation, text: rawText } });
  } catch (error) {
    return handleRouteError(error, "POST /api/explain");
  }
}
