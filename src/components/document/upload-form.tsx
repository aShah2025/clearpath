"use client";

import { Camera, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { GuestExplanation } from "@/components/document/types";
import { LanguagePicker } from "@/components/language/language-picker";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";
import { MAX_UPLOAD_BYTES } from "@/lib/storage/file-types";
import { cn } from "@/lib/utils";

type Mode = "file" | "text";
type Stage = "idle" | "uploading" | "reading" | "error";

const MAX_IMAGE_EDGE = 2200;

/** Shrinks phone photos so uploads are fast on mobile data. PDFs pass through. */
async function prepareFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string; issues?: { message: string }[] } };
    return body.error?.issues?.[0]?.message ?? body.error?.message ?? "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

type UploadFormProps =
  | { variant: "account" }
  /** No account: the explanation comes straight back and nothing is stored. */
  | { variant: "guest"; onExplained: (explanation: GuestExplanation) => void };

export function UploadForm(props: UploadFormProps) {
  const router = useRouter();
  const { tag, locale, t } = useLanguage();
  const [mode, setMode] = useState<Mode>("file");
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const busy = stage === "uploading" || stage === "reading";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setStage("uploading");

    try {
      const data = new FormData(event.currentTarget);
      const file = data.get("file");
      if (mode === "file" && file instanceof File && file.size > 0) {
        const prepared = await prepareFile(file);
        if (prepared.size > MAX_UPLOAD_BYTES) {
          setError(locale === "en" ? "This file is too large. Use a smaller file, split the PDF, or paste the text." : t.fileHint);
          setStage("error");
          return;
        }
        data.set("file", prepared);
      } else {
        data.delete("file");
      }

      if (props.variant === "guest") {
        setStage("reading");
        const response = await fetch("/api/explain", { method: "POST", body: data });
        if (!response.ok) throw new Error(await errorMessage(response));
        const { explanation } = (await response.json()) as {
          explanation: Omit<GuestExplanation, "fileName" | "createdAt">;
        };
        const upload = data.get("file");
        props.onExplained({
          ...explanation,
          fileName: upload instanceof File && upload.name ? upload.name : t.text,
          createdAt: new Date().toISOString(),
        });
        setStage("idle");
        return;
      }

      const created = await fetch("/api/documents", { method: "POST", body: data });
      if (!created.ok) throw new Error(await errorMessage(created));
      const { document } = (await created.json()) as { document: { id: string } };

      setStage("reading");
      const processed = await fetch(`/api/documents/${document.id}/process`, { method: "POST" });
      if (!processed.ok && processed.status !== 502) throw new Error(await errorMessage(processed));
      // A failed reading still has a page, with a "try again" button.
      router.push(`/documents/${document.id}`);
    } catch (caught) {
      setStage("error");
      setError(locale === "en" && caught instanceof Error && !(caught instanceof TypeError) ? caught.message : t.retry);
    }
  }

  const tabClass = (active: boolean) =>
    cn(
      "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border px-3 font-medium",
      active ? "bg-primary text-primary-foreground" : "hover:bg-accent",
    );

  return (
    <form onSubmit={handleSubmit} lang={locale} dir={languageDirection(locale)} className="mt-6 space-y-6 print:hidden">
      <LanguagePicker shortcuts />
      <input type="hidden" name="targetLanguage" value={tag} />
      <div role="group" aria-label={`${t.photo} / ${t.paste}`} className="flex gap-2">
        <button type="button" aria-pressed={mode === "file"} onClick={() => setMode("file")} className={tabClass(mode === "file")}>
          <Camera className="size-4 shrink-0" aria-hidden /> {t.photo}
        </button>
        <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")} className={tabClass(mode === "text")}>
          <FileText className="size-4 shrink-0" aria-hidden /> {t.paste}
        </button>
      </div>

      {mode === "file" ? (
        <div>
          <label htmlFor="file" className="block font-medium">
            {t.file}
          </label>
          <input
            id="file"
            name="file"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="mt-1 block min-h-11 w-full rounded-md border border-input bg-background p-2"
          />
          <p className="mt-1 text-sm text-muted-foreground">
            {t.fileHint}
          </p>
        </div>
      ) : (
        <div>
          <label htmlFor="text" className="block font-medium">
            {t.text}
          </label>
          <textarea
            id="text"
            name="text"
            required
            minLength={20}
            maxLength={200000}
            rows={10}
            dir="auto"
            className="mt-1 w-full rounded-md border border-input bg-background p-3"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}

      <button
        type="submit"
        aria-disabled={busy}
        onClick={(event) => {
          if (busy) event.preventDefault();
        }}
        className="min-h-11 w-full rounded-md bg-primary px-4 font-semibold text-primary-foreground"
      >
        {t.submit}
      </button>
      <p role="status" className="text-center font-medium">
        {stage === "uploading" ? t.uploading : stage === "reading" ? t.reading : ""}
      </p>
    </form>
  );
}
