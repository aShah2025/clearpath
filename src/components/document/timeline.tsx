"use client";

import { AlertTriangle, Quote } from "lucide-react";
import { useState } from "react";
import { DueBadge } from "@/components/document/due-badge";
import type { TimelineEntry } from "@/components/document/types";
import { formatLocale, languageDirection } from "@/lib/ai/languages";
import { estimateDueDate } from "@/lib/calendar/estimate";
import { interfaceCopy } from "@/lib/i18n/copy";
import { cn } from "@/lib/utils";

type TimelineProps = {
  items: TimelineEntry[];
  languageTag: string;
  sourceLanguage?: string | null;
  /** When false, check-offs stay in the browser. */
  persist: boolean;
  /** YYYY-MM-DD the person got the document, used to estimate relative deadlines. */
  receivedDate: string | null;
  /** Called with every item after a step is checked or unchecked. */
  onItemsChange?: (items: TimelineEntry[]) => void;
};

const PRIORITY_STYLES = {
  HIGH: { label: "urgent", className: "bg-destructive text-destructive-foreground" },
  MEDIUM: { label: "important", className: "bg-warning text-warning-foreground" },
  LOW: { label: "helpful", className: "bg-secondary text-secondary-foreground" },
} as const;

export function formatDueDate(iso: string, languageTag: string): string {
  return new Intl.DateTimeFormat(formatLocale(languageTag), { dateStyle: "full", timeZone: "UTC" }).format(new Date(iso));
}

export function Timeline({ items, languageTag, sourceLanguage, persist, receivedDate, onItemsChange }: TimelineProps) {
  const { t } = interfaceCopy(languageTag);
  const contentDirection = languageDirection(languageTag);
  const [entries, setEntries] = useState(items);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());

  function setCompleted(id: string, isCompleted: boolean) {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, isCompleted } : entry)));
  }

  async function toggle(id: string, isCompleted: boolean) {
    setError(null);
    const next = entries.map((entry) => (entry.id === id ? { ...entry, isCompleted } : entry));
    setEntries(next);
    onItemsChange?.(next);
    if (!persist) return;
    setSaving((current) => new Set(current).add(id));
    try {
      const response = await fetch(`/api/action-items/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isCompleted }),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
    } catch {
      setCompleted(id, !isCompleted);
      setError(t.retry);
    } finally {
      setSaving((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  const done = entries.filter((entry) => entry.isCompleted).length;

  return (
    <div>
      {entries.length > 0 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <progress aria-label={t.steps} max={entries.length} value={done} className="h-2 w-24 accent-primary" />
          <span dir="ltr" aria-live="polite">{done} / {entries.length}</span>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <ol className="mt-4 space-y-3">
        {entries.map((entry) => {
          const priority = PRIORITY_STYLES[entry.priority];
          const estimate =
            // Shown beside an exact date too: "answer within 5 days" can come
            // before a hearing date on the same step.
            entry.deadlineVerified && entry.relativeDays && receivedDate
              ? estimateDueDate(receivedDate, entry.relativeDays, entry.businessDays)
              : null;
          return (
            <li key={entry.id} className={cn("break-inside-avoid rounded-lg border p-4", entry.isCompleted ? "bg-muted" : "bg-card")}>
              <div className="flex items-start gap-3">
                <input
                  id={`step-${entry.id}`}
                  type="checkbox"
                  checked={entry.isCompleted}
                  disabled={saving.has(entry.id)}
                  onChange={(event) => toggle(entry.id, event.target.checked)}
                  className="mt-1 size-6 shrink-0 accent-primary print:hidden"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("rounded px-2 py-0.5 text-xs font-semibold", priority.className)}>
                      {t[priority.label]}
                    </span>
                    {entry.dueDate && entry.deadlineVerified && (
                      <>
                        <time dateTime={entry.dueDate.slice(0, 10)} lang={languageTag} dir={contentDirection} className="text-sm font-semibold">{formatDueDate(entry.dueDate, languageTag)}</time>
                        {!entry.isCompleted && <DueBadge dueDate={entry.dueDate} locale={formatLocale(languageTag)} />}
                      </>
                    )}
                    {estimate && (
                      <>
                        <span className="text-sm font-semibold">
                          {t.estimated}: <time dateTime={estimate.slice(0, 10)} lang={languageTag} dir={contentDirection}>{formatDueDate(estimate, languageTag)}</time>
                        </span>
                        {!entry.isCompleted && <DueBadge dueDate={estimate} locale={formatLocale(languageTag)} />}
                      </>
                    )}
                  </div>
                  <label htmlFor={`step-${entry.id}`} lang={languageTag} dir={contentDirection} className={cn("mt-1 block font-semibold break-words", entry.isCompleted && "line-through")}>
                    {entry.title}
                  </label>
                  <p lang={languageTag} dir={contentDirection} className="mt-1 text-sm whitespace-pre-line break-words">{entry.description}</p>

                  {entry.deadlineText && (
                    <div className="mt-2 text-sm">
                      <p>
                        <span className="font-semibold">{t.deadline}: </span>
                        <bdi lang={sourceLanguage ?? ""} className="whitespace-pre-line">{entry.deadlineText}</bdi>
                      </p>
                      {!entry.deadlineVerified && (
                        <p className="mt-1 flex items-start gap-1 font-medium text-destructive">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                          {t.checkDate}
                        </p>
                      )}
                    </div>
                  )}

                  {entry.sourceQuote && (
                    <figure className="mt-2 rounded-md border-s-4 border-primary bg-muted p-2 text-sm">
                      <figcaption className="flex items-center gap-1 font-semibold">
                        <Quote className="size-3.5" aria-hidden /> {t.original}
                      </figcaption>
                      <blockquote lang={sourceLanguage ?? ""} dir="auto" className="mt-1 break-words italic">
                        {entry.sourceQuote}
                      </blockquote>
                    </figure>
                  )}

                  <p className="mt-2 text-sm">
                    <span className="font-semibold">{t.consequence}: </span>
                    <bdi lang={languageTag} dir={contentDirection}>{entry.consequence}</bdi>
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
