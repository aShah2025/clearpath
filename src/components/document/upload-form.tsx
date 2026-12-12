"use client";

import { Camera, FileCheck2, FileText, Languages, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ReadingProgress } from "@/components/document/reading-progress";
import type { GuestExplanation } from "@/components/document/types";
import { LanguagePicker } from "@/components/language/language-picker";
import { useLanguage } from "@/components/language/language-provider";
import { getLanguage, languageDirection } from "@/lib/ai/languages";
import { localToday } from "@/lib/calendar/days-until";
import { buildSample } from "@/lib/demo/sample-notice";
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
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pickingLanguage, setPickingLanguage] = useState(false);
  const busy = stage === "uploading" || stage === "reading";

  /** Fills in a made-up eviction notice, so anyone can try the real flow. */
  function fillSample() {
    setMode("text");
    setText(buildSample(localToday()).notice);
    setError(null);
  }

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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-muted/60 px-4 py-3">
        <Languages className="size-5 shrink-0 text-primary" aria-hidden />
        <p className="min-w-0 flex-1">
          <span className="text-sm text-muted-foreground">{t.language}: </span>
          <bdi lang={tag} className="font-semibold">{getLanguage(tag)?.name}</bdi>
        </p>
        <button
          type="button"
          aria-expanded={pickingLanguage}
          onClick={() => setPickingLanguage((open) => !open)}
          className="min-h-11 rounded-md border bg-background px-3 text-sm font-semibold hover:bg-accent"
        >
          {t.change}
        </button>
      </div>
      {pickingLanguage && <LanguagePicker shortcuts />}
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
          <label
            htmlFor="file"
            className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/50 bg-accent px-4 py-6 text-center hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-ring"
          >
            {fileName ? (
              <FileCheck2 className="size-10 text-success" aria-hidden />
            ) : (
              <Camera className="size-10 text-primary" aria-hidden />
            )}
            <span className="text-lg font-semibold">{t.file}</span>
            {fileName && <bdi className="max-w-full truncate text-sm font-medium">{fileName}</bdi>}
            <input
              id="file"
              name="file"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
              className="sr-only"
            />
          </label>
          <p className="mt-2 text-sm text-muted-foreground">{t.fileHint}</p>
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
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="mt-1 w-full rounded-md border border-input bg-background p-3"
          />
        </div>
      )}

      {props.variant === "guest" && !busy && (
        <button
          type="button"
          onClick={fillSample}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
        >
          <Sparkles className="size-4" aria-hidden /> {t.sample}
        </button>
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
        className="min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
      >
        {t.submit}
      </button>
      <p role="status" className="sr-only">
        {stage === "uploading" ? t.uploading : stage === "reading" ? t.reading : ""}
      </p>
      {busy && <ReadingProgress steps={[t.wait1, t.wait2, t.wait3]} hint={t.waitHint} />}
    </form>
  );
}
