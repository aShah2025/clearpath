"use client";

import { useState, type FormEvent } from "react";
import { ReadAloudButton } from "@/components/document/read-aloud-button";
import { languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

/** A stored document (signed in), or the document's text kept in the browser. */
export type AskSource =
  | { kind: "document"; documentId: string }
  | { kind: "text"; text: string; targetLanguage: string };

type AskQuestionProps = {
  source: AskSource;
  languageTag: string;
};

export function AskQuestion({ source, languageTag }: AskQuestionProps) {
  const { locale, t } = interfaceCopy(languageTag);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setAnswer(null);
    try {
      const response =
        source.kind === "document"
          ? await fetch(`/api/documents/${source.documentId}/ask`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ question }),
            })
          : await fetch("/api/explain/ask", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ question, text: source.text, targetLanguage: source.targetLanguage }),
            });
      let body: { answer?: string; error?: { message?: string; issues?: { message: string }[] } } = {};
      try {
        body = await response.json();
      } catch {
        // A non-JSON error page; fall through to the generic message.
      }
      if (!response.ok || !body.answer) {
        throw new Error(body.error?.issues?.[0]?.message ?? body.error?.message ?? t.retry);
      }
      setAnswer(body.answer);
    } catch (caught) {
      setError(locale === "en" && caught instanceof Error && !(caught instanceof TypeError) ? caught.message : t.retry);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="ask-heading" lang={locale} dir={languageDirection(locale)} className="rounded-lg border p-4 print:hidden">
      <h2 id="ask-heading" className="text-lg font-semibold">
        {t.askTitle}
      </h2>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <label htmlFor="question" className="block text-sm font-medium">
          {t.question}
        </label>
        <input
          id="question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          minLength={3}
          required
          dir="auto"
          className="min-h-11 w-full rounded-md border border-input bg-background px-3"
        />
        <button type="submit" disabled={pending} className="min-h-11 rounded-md bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60">
          {pending ? t.reading : t.ask}
        </button>
      </form>
      <div aria-live="polite">
        {error && <p className="mt-3 font-medium text-destructive">{error}</p>}
        {answer && (
          <div className="mt-3 rounded-md bg-accent p-3" lang={languageTag} dir={languageDirection(languageTag)}>
            <p className="whitespace-pre-line">{answer}</p>
            <div className="mt-2">
              <ReadAloudButton text={answer} languageTag={languageTag} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
