"use client";

import { CalendarClock, CheckCircle2, ListChecks } from "lucide-react";
import { DueBadge } from "@/components/document/due-badge";
import { formatDueDate } from "@/components/document/timeline";
import type { DocumentOverview, TimelineEntry } from "@/components/document/types";
import { languageDirection } from "@/lib/ai/languages";
import { estimateDueDate } from "@/lib/calendar/estimate";
import { interfaceCopy } from "@/lib/i18n/copy";

type AtAGlanceProps = {
  overview: Partial<DocumentOverview>;
  items: TimelineEntry[];
  languageTag: string;
  sourceLanguage?: string | null;
  /** YYYY-MM-DD the person got the document, for "within N days" deadlines. */
  receivedDate: string;
};

type NextDeadline =
  | { kind: "date"; iso: string; estimated: boolean; item: TimelineEntry }
  | { kind: "needs-date"; item: TimelineEntry }
  | null;

/** The soonest open deadline, using an estimate for "within N days" once the received date is known. */
function nextDeadline(items: TimelineEntry[], receivedDate: string): NextDeadline {
  let best: NextDeadline = null;
  let waiting: TimelineEntry | null = null;
  for (const item of items) {
    if (item.isCompleted || !item.deadlineVerified) continue;
    const estimate =
      item.relativeDays && receivedDate ? estimateDueDate(receivedDate, item.relativeDays, item.businessDays) : null;
    if (item.relativeDays && !receivedDate) waiting ??= item;
    for (const [iso, estimated] of [[item.dueDate, false], [estimate, true]] as const) {
      // ISO dates sort as text.
      if (iso && (best?.kind !== "date" || iso < best.iso)) best = { kind: "date", iso, estimated, item };
    }
  }
  // An unknown "within 5 days" may come before any exact date, so ask for the day first.
  return waiting ? { kind: "needs-date", item: waiting } : best;
}

/**
 * The top of an explanation: what the document is, the next deadline and how
 * many days are left, the first thing to do, and key facts found word for word
 * in the document.
 */
export function AtAGlance({ overview, items, languageTag, sourceLanguage, receivedDate }: AtAGlanceProps) {
  const { locale, t } = interfaceCopy(languageTag);
  const contentDirection = languageDirection(languageTag);
  const next = nextDeadline(items, receivedDate);
  const first = items.find((item) => !item.isCompleted && item.priority === "HIGH") ?? items.find((item) => !item.isCompleted);
  const facts = overview.keyFacts ?? [];

  return (
    <section aria-labelledby="glance-heading" className="overflow-hidden rounded-2xl border-2 border-primary/30 bg-card shadow-sm">
      <div className="bg-primary px-4 py-3 text-primary-foreground">
        <h2 id="glance-heading" className="text-sm font-semibold tracking-wide uppercase">
          {t.glance}
        </h2>
        {overview.documentType && (
          <p lang={languageTag} dir={contentDirection} className="mt-0.5 text-xl leading-snug font-bold">
            {overview.documentType}
          </p>
        )}
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <div className="rounded-xl bg-muted p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <CalendarClock className="size-4" aria-hidden /> {t.nextDeadline}
          </p>
          {next?.kind === "date" && (
            <>
              <p className="mt-1 text-lg leading-snug font-bold">
                <time dateTime={next.iso.slice(0, 10)} lang={languageTag} dir={contentDirection}>
                  {formatDueDate(next.iso, languageTag)}
                </time>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <DueBadge dueDate={next.iso} locale={locale} className="text-sm" />
                {next.estimated && <span className="text-sm text-muted-foreground">{t.estimated}</span>}
              </div>
            </>
          )}
          {next?.kind === "needs-date" && (
            <>
              <p className="mt-1 text-lg leading-snug font-bold">
                <bdi lang={sourceLanguage ?? ""}>{next.item.deadlineText}</bdi>
              </p>
              <a href="#received-date" className="mt-1 inline-block text-sm font-semibold text-primary underline underline-offset-4">
                {t.needsDate}
              </a>
            </>
          )}
          {!next && <p className="mt-1 text-lg font-bold">—</p>}
        </div>

        {first && (
          <div className="rounded-xl bg-muted p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <ListChecks className="size-4" aria-hidden /> {t.doFirst}
            </p>
            <p lang={languageTag} dir={contentDirection} className="mt-1 text-lg leading-snug font-bold">
              {first.title}
            </p>
          </div>
        )}
      </div>

      {facts.length > 0 && (
        <div className="border-t px-4 pt-3 pb-4">
          <h3 className="text-sm font-semibold">{t.keyFacts}</h3>
          <dl className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={`${fact.label}-${fact.value}`} className="min-w-0">
                <dt lang={languageTag} dir={contentDirection} className="text-sm text-muted-foreground">
                  {fact.label}
                </dt>
                <dd lang={sourceLanguage ?? ""} dir="auto" className="font-semibold break-words">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <CheckCircle2 className="size-3.5 text-success" aria-hidden /> {t.found}
          </p>
        </div>
      )}
    </section>
  );
}
