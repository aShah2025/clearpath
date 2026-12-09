"use client";

import { Copy, Languages } from "lucide-react";
import { useId, useState } from "react";
import { getLanguage } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

export function InterpreterCard({ languageTag }: { languageTag: string }) {
  const language = getLanguage(languageTag) ?? getLanguage("en")!;
  const { t } = interfaceCopy(language.tag);
  const id = useId();
  const [feedback, setFeedback] = useState<{ tag: string; copied: boolean } | null>(null);
  const message = `I need language assistance in ${language.englishName}. Please tell me how to request an interpreter.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setFeedback({ tag: language.tag, copied: true });
    } catch {
      setFeedback({ tag: language.tag, copied: false });
    }
  }

  return (
    <section aria-labelledby={id} className="rounded-lg border bg-accent p-4">
      <h2 id={id} className="flex items-center gap-2 text-lg font-semibold"><Languages aria-hidden className="size-5 shrink-0 text-primary" />{t.interpreter}</h2>
      <p className="mt-1 text-sm">{t.interpreterHint}</p>
      <div className="mt-3 rounded-md border bg-background p-3">
        <p className="text-sm font-semibold text-primary"><bdi lang={language.tag}>{language.name}</bdi></p>
        <p lang="en" dir="ltr" className="mt-1 text-start font-medium">{message}</p>
      </div>
      <button type="button" onClick={copy} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted print:hidden">
        <Copy aria-hidden className="size-4" />{t.copy}
      </button>
      {feedback?.tag === language.tag && <p role="status" className="mt-2 text-sm print:hidden">{feedback.copied ? t.copied : t.interpreterHint}</p>}
    </section>
  );
}
