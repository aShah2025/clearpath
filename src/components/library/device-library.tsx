"use client";

import { FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DueBadge } from "@/components/document/due-badge";
import { openSavedHref } from "@/components/document/guest-explainer";
import type { GuestExplanation } from "@/components/document/types";
import { useLanguage } from "@/components/language/language-provider";
import { estimateDueDate } from "@/lib/calendar/estimate";
import { clearLibrary, removeFromLibrary, useLibrary } from "@/lib/library/device";

/** The earliest open, confirmed deadline of a saved explanation, as an ISO date. */
function nextDeadline(entry: GuestExplanation): string | null {
  const dates = entry.items
    .filter((item) => !item.isCompleted && item.deadlineVerified)
    .flatMap((item) => {
      const estimate =
        item.relativeDays && entry.receivedDate ? estimateDueDate(entry.receivedDate, item.relativeDays, item.businessDays) : null;
      return [item.dueDate, estimate].filter((date): date is string => Boolean(date));
    })
    .sort();
  return dates[0] ?? null;
}

/** Explanations saved on this device, with their next deadline. */
export function DeviceLibrary() {
  const { locale, t } = useLanguage();
  const library = useLibrary();
  const [status, setStatus] = useState<string | null>(null);

  function remove(createdAt: string) {
    setStatus(removeFromLibrary(createdAt) ? t.deleted : t.retry);
  }

  function removeAll() {
    if (!window.confirm(t.deleteAll)) return;
    setStatus(clearLibrary() ? t.deletedAll : t.retry);
  }

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <section aria-labelledby="device-heading">
      <h2 id="device-heading" className="text-xl font-semibold">
        {t.onDevice}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.libraryHint}</p>
      <p role="status" className="mt-2 text-sm font-medium">
        {status ?? ""}
      </p>
      {library.length === 0 ? (
        <div className="mt-3 rounded-lg border border-dashed p-6 text-center">
          <p className="text-muted-foreground">{t.libraryEmpty}</p>
          <Link href="/explain" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-foreground">
            {t.explain}
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-3 space-y-3">
            {library.map((entry) => {
              const due = nextDeadline(entry);
              const done = entry.items.filter((item) => item.isCompleted).length;
              return (
                <li key={entry.createdAt} className="flex items-stretch gap-2 rounded-lg border bg-card">
                  <Link href={openSavedHref(entry.createdAt)} className="flex min-w-0 flex-1 items-start gap-3 rounded-s-lg p-3 hover:bg-accent">
                    <FileText className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0">
                      <bdi className="line-clamp-2 block font-semibold break-words">{entry.documentType || entry.fileName}</bdi>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <time dateTime={entry.createdAt}>{dateFormat.format(new Date(entry.createdAt))}</time>
                        {entry.items.length > 0 && (
                          <span>
                            {done}/{entry.items.length} {t.stepsDone}
                          </span>
                        )}
                        {due && <DueBadge dueDate={due} locale={locale} />}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(entry.createdAt)}
                    aria-label={`${t.delete}: ${entry.documentType || entry.fileName}`}
                    className="inline-flex min-w-11 items-center justify-center rounded-e-lg border-s text-destructive hover:bg-accent"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={removeAll} className="mt-4 min-h-11 text-sm font-medium text-destructive underline underline-offset-4">
            {t.deleteAll}
          </button>
        </>
      )}
    </section>
  );
}
