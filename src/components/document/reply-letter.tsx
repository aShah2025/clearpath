"use client";

import { Copy, Download, Loader2, Mail } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type { AskSource } from "@/components/document/ask-question";
import { localToday } from "@/lib/calendar/days-until";
import { languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";
import { usePreferences } from "@/lib/preferences/device";
import { fillLetterDetails } from "@/lib/preferences/schema";

type LetterKind = "HARDSHIP" | "PAYMENT_PLAN" | "MORE_TIME" | "DISAGREE";

type ReplyLetterProps = {
  source: AskSource;
  languageTag: string;
  /** Language the document is written in; the letter is written in it too. */
  sourceLanguage?: string | null;
};

/** Drafts an editable reply to the sender of the document. */
export function ReplyLetter({ source, languageTag, sourceLanguage }: ReplyLetterProps) {
  const { locale, t } = interfaceCopy(languageTag);
  const noteId = useId();
  const letterId = useId();
  const [kind, setKind] = useState<LetterKind>("PAYMENT_PLAN");
  const [note, setNote] = useState("");
  const [letter, setLetter] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filled, setFilled] = useState(false);
  const preferences = usePreferences();

  const kinds: { value: LetterKind; label: string }[] = [
    { value: "PAYMENT_PLAN", label: t.letterPlan },
    { value: "MORE_TIME", label: t.letterTime },
    { value: "HARDSHIP", label: t.letterHardship },
    { value: "DISAGREE", label: t.letterDisagree },
  ];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setCopied(false);
    try {
      const response =
        source.kind === "document"
          ? await fetch(`/api/documents/${source.documentId}/letter`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ kind, note, today: localToday() }),
            })
          : await fetch("/api/explain/letter", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ kind, note, today: localToday(), text: source.text }),
            });
      let body: { letter?: string; error?: { message?: string; issues?: { message: string }[] } } = {};
      try {
        body = await response.json();
      } catch {
        // A non-JSON error page; fall through to the generic message.
      }
      if (!response.ok || !body.letter) {
        throw new Error(body.error?.issues?.[0]?.message ?? body.error?.message ?? t.retry);
      }
      // The person's details are added here, on the device; they never go to the AI.
      const withDetails = fillLetterDetails(body.letter, preferences);
      setFilled(withDetails !== body.letter);
      setLetter(withDetails);
    } catch (caught) {
      setError(locale === "en" && caught instanceof Error && !(caught instanceof TypeError) ? caught.message : t.retry);
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    if (!letter) return;
    const url = URL.createObjectURL(new Blob([letter], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "clearpath-letter.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  const letterLanguage = sourceLanguage && sourceLanguage !== "und" ? sourceLanguage : undefined;

  return (
    <section aria-labelledby="letter-heading" lang={locale} dir={languageDirection(locale)} className="rounded-lg border bg-card p-4 print:hidden">
      <h2 id="letter-heading" className="flex items-center gap-2 text-lg font-semibold">
        <Mail className="size-5 text-primary" aria-hidden /> {t.letterTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.letterHint}</p>

      <form onSubmit={submit} className="mt-3 space-y-3">
        <fieldset>
          <legend className="sr-only">{t.letterTitle}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {kinds.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium has-[:checked]:border-primary has-[:checked]:bg-accent"
              >
                <input
                  type="radio"
                  name="letter-kind"
                  value={option.value}
                  checked={kind === option.value}
                  onChange={() => setKind(option.value)}
                  className="size-4 accent-[var(--primary)]"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={noteId} className="block text-sm font-medium">
            {t.letterNote}
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            rows={2}
            dir="auto"
            placeholder={t.letterNoteHint}
            className="mt-1 w-full rounded-md border border-input bg-background p-3"
          />
        </div>
        <button
          type="submit"
          aria-disabled={pending}
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? t.letterWriting : t.letterWrite}
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="mt-3 font-medium text-destructive">{error}</p>}
        {letter && (
          <div className="mt-4">
            <label htmlFor={letterId} className="block font-semibold">
              {t.letterYours}
            </label>
            <p className="text-sm text-muted-foreground">{t.letterEdit}</p>
            {filled && <p className="text-sm font-medium text-success">{t.filledIn}</p>}
            <textarea
              id={letterId}
              value={letter}
              onChange={(event) => setLetter(event.target.value)}
              rows={14}
              lang={letterLanguage}
              dir="auto"
              className="mt-2 w-full rounded-md border border-input bg-background p-3 font-serif leading-relaxed"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copy}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                <Copy className="size-4" aria-hidden /> {t.copy}
              </button>
              <button
                type="button"
                onClick={download}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                <Download className="size-4" aria-hidden /> {t.letterDownload}
              </button>
              <span role="status" className="self-center text-sm">
                {copied ? t.copied : ""}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium">{t.letterKeep}</p>
          </div>
        )}
      </div>
    </section>
  );
}
