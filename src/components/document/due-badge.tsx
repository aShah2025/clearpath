"use client";

import { useSyncExternalStore } from "react";
import { daysUntil, formatDaysUntil, localToday, urgencyOf } from "@/lib/calendar/days-until";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/**
 * The reader's local date, or null during server rendering and hydration.
 * The server doesn't know the reader's time zone, so anything that depends
 * on "today" renders only in the browser, without a hydration mismatch.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(noop, localToday, () => null);
}

const STYLES = {
  passed: "bg-destructive text-destructive-foreground",
  soon: "bg-warning text-warning-foreground",
  later: "bg-secondary text-secondary-foreground",
} as const;

type DueBadgeProps = {
  /** ISO timestamp at midnight UTC. */
  dueDate: string;
  /** Locale for "in 3 days" / "tomorrow". */
  locale: string;
  className?: string;
};

/** "today", "in 3 days", "6 days ago": colored by how urgent it is. */
export function DueBadge({ dueDate, locale, className }: DueBadgeProps) {
  const today = useLocalToday();
  if (!today) return null;
  const days = daysUntil(dueDate, today);
  return (
    <span lang={locale} className={cn("rounded px-2 py-0.5 text-xs font-semibold", STYLES[urgencyOf(days)], className)}>
      {formatDaysUntil(days, locale)}
    </span>
  );
}
