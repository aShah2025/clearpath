"use client";

import { useState } from "react";
import { DocumentResult } from "@/components/document/document-result";
import { useLocalToday } from "@/components/document/due-badge";
import { buildSample, SAMPLE_FALLBACK_TODAY } from "@/lib/demo/sample-notice";
import { cn } from "@/lib/utils";

export function DemoView() {
  const [selected, setSelected] = useState(0);
  const today = useLocalToday() ?? SAMPLE_FALLBACK_TODAY;
  const sample = buildSample(today);
  const result = sample.results[selected];

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="original-heading">
        <h2 id="original-heading" className="text-lg font-semibold">
          The original notice
        </h2>
        <pre className="mt-3 max-h-96 overflow-auto rounded-lg border bg-muted p-4 font-mono text-sm whitespace-pre-wrap" tabIndex={0}>
          {sample.notice}
        </pre>
      </section>

      <div>
        <div role="group" aria-label="Choose a language" className="mb-4 flex gap-2">
          {sample.results.map((option, index) => (
            <button
              key={option.languageTag}
              type="button"
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              lang={option.languageTag}
              className={cn(
                "min-h-11 rounded-md border px-4 text-sm font-medium",
                selected === index ? "bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <DocumentResult
          key={`${result.languageTag}-${today}`}
          summary={result.summary}
          overview={result.overview}
          items={result.items}
          languageTag={result.languageTag}
          sourceLanguage="en"
          persist={false}
          letterSource={{ kind: "text", text: sample.notice, targetLanguage: result.languageTag }}
          initialReceivedDate={sample.servedDate}
        />
      </div>
    </div>
  );
}
