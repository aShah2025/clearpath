"use client";

import { Copy, Phone } from "lucide-react";
import { useState } from "react";
import { ReadAloudButton } from "@/components/document/read-aloud-button";
import { languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

type CallScriptProps = {
  script: string;
  languageTag: string;
};

/** What to say on the phone to legal aid, ready to read out or copy. */
export function CallScript({ script, languageTag }: CallScriptProps) {
  const { t } = interfaceCopy(languageTag);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="call-heading" className="rounded-lg border bg-card p-4">
      <h2 id="call-heading" className="flex items-center gap-2 text-lg font-semibold">
        <Phone className="size-5 text-primary" aria-hidden /> {t.callTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.callHint}</p>
      <blockquote
        lang={languageTag}
        dir={languageDirection(languageTag)}
        className="mt-3 rounded-md border-s-4 border-primary bg-accent p-3 text-lg leading-relaxed whitespace-pre-line"
      >
        {script}
      </blockquote>
      <div className="mt-3 flex flex-wrap gap-2 print:hidden">
        <ReadAloudButton text={script} languageTag={languageTag} />
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
        >
          <Copy className="size-4" aria-hidden /> {t.copy}
        </button>
        <span role="status" className="self-center text-sm">
          {copied ? t.copied : ""}
        </span>
      </div>
    </section>
  );
}
