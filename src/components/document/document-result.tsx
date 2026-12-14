"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import type { AskSource } from "@/components/document/ask-question";
import { AtAGlance } from "@/components/document/at-a-glance";
import { CalendarButton } from "@/components/document/calendar-button";
import { CallScript } from "@/components/document/call-script";
import { LegalHelp } from "@/components/document/legal-help";
import { NoticeCheck } from "@/components/document/notice-check";
import { ReadAloudButton } from "@/components/document/read-aloud-button";
import { ReplyLetter } from "@/components/document/reply-letter";
import { Timeline } from "@/components/document/timeline";
import type { DocumentOverview, TimelineEntry } from "@/components/document/types";
import { languageDirection } from "@/lib/ai/languages";
import { estimateDueDate } from "@/lib/calendar/estimate";
import { interfaceCopy } from "@/lib/i18n/copy";
import { parseNoticeFacts } from "@/lib/legal/notice-rules";

type DocumentResultProps = {
  summary: string;
  /** Document type, key facts and call script; missing in older saved explanations. */
  overview?: Partial<DocumentOverview>;
  items: TimelineEntry[];
  languageTag: string;
  sourceLanguage?: string | null;
  persist: boolean;
  /** Where the reply-letter writer reads the document from; no letter writer without it. */
  letterSource?: AskSource;
  /** YYYY-MM-DD saved earlier for the day the notice arrived. */
  initialReceivedDate?: string;
  /** Called when check-offs or the received date change, for saving on the device. */
  onProgress?: (progress: { items: TimelineEntry[]; receivedDate: string }) => void;
};

export function DocumentResult({
  summary,
  overview = {},
  items: initialItems,
  languageTag,
  sourceLanguage,
  persist,
  letterSource,
  initialReceivedDate = "",
  onProgress,
}: DocumentResultProps) {
  const { locale, t } = interfaceCopy(languageTag);
  const [receivedDate, setReceivedDate] = useState(initialReceivedDate);
  const [items, setItems] = useState(initialItems);

  function changeReceivedDate(value: string) {
    setReceivedDate(value);
    onProgress?.({ items, receivedDate: value });
  }

  function changeItems(next: TimelineEntry[]) {
    setItems(next);
    onProgress?.({ items: next, receivedDate });
  }
  // Saved explanations come from the device's storage, so re-check the shape.
  const notice = parseNoticeFacts(overview.notice);
  const needsReceivedDate = items.some((item) => item.deadlineVerified && item.relativeDays);

  const calendarItems = items.filter((item) => item.deadlineVerified).map((item) => {
    const estimate =
      item.relativeDays && receivedDate ? estimateDueDate(receivedDate, item.relativeDays, item.businessDays) : null;
    // The calendar gets whichever deadline comes first; ISO dates sort as text.
    const useEstimate = estimate !== null && (item.dueDate === null || estimate < item.dueDate);
    return {
      ...item,
      title: useEstimate ? `${item.title} (${t.estimated})` : item.title,
      description: [item.description, item.deadlineText && `${t.deadline}: ${item.deadlineText}`]
        .filter(Boolean)
        .join("\n\n"),
      dueDate: useEstimate ? estimate : item.dueDate,
    };
  });

  return (
    <div className="space-y-6" lang={locale} dir={languageDirection(locale)}>
      <AtAGlance
        overview={overview}
        items={items}
        languageTag={languageTag}
        sourceLanguage={sourceLanguage}
        receivedDate={receivedDate}
      />
      {notice && <NoticeCheck notice={notice} languageTag={languageTag} />}
      <section aria-labelledby="summary-heading" className="rounded-lg border-s-4 border-primary bg-accent p-4">
        <h2 id="summary-heading" className="text-lg font-semibold">
          {t.summary}
        </h2>
        <p className="mt-2 text-lg leading-relaxed" lang={languageTag} dir={languageDirection(languageTag)}>{summary}</p>
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <ReadAloudButton text={summary} languageTag={languageTag} />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
          >
            <Printer className="size-4" aria-hidden />
            {t.print}
          </button>
        </div>
      </section>

      {needsReceivedDate && (
        <section aria-labelledby="received-heading" className="scroll-mt-4 rounded-lg border-2 border-warning p-4 print:hidden">
          <h2 id="received-heading" className="text-lg font-semibold">
            {t.received}
          </h2>
          <p className="mt-1 text-sm">
            {t.receivedHint}
          </p>
          <input
            id="received-date"
            type="date"
            aria-labelledby="received-heading"
            value={receivedDate}
            onChange={(event) => changeReceivedDate(event.target.value)}
            className="mt-1 min-h-11 rounded-md border border-input bg-background px-3"
          />
        </section>
      )}

      <section aria-labelledby="steps-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="steps-heading" className="text-lg font-semibold">
            {t.steps}
          </h2>
          <CalendarButton items={calendarItems} label={t.calendar} />
        </div>
        <div className="mt-3">
          <Timeline
            items={initialItems}
            languageTag={languageTag}
            sourceLanguage={sourceLanguage}
            persist={persist}
            receivedDate={receivedDate || null}
            onItemsChange={changeItems}
          />
        </div>
      </section>

      {overview.callScript && <CallScript script={overview.callScript} languageTag={languageTag} />}
      {letterSource && <ReplyLetter source={letterSource} languageTag={languageTag} sourceLanguage={sourceLanguage} />}

      <LegalHelp languageTag={languageTag} />
      <p className="rounded-md border bg-muted p-3 text-sm">{t.warning}</p>
    </div>
  );
}
