const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in the reader's own time zone, as YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Whole days from `today` (YYYY-MM-DD, the reader's local date) until a due
 * date stored as midnight UTC. Negative once the date has passed.
 *
 * Due dates are calendar days, not instants: "November 14" is compared with
 * the reader's own "today", so it never shifts with their time zone.
 */
export function daysUntil(dueIso: string, today: string): number {
  const due = Date.UTC(Number(dueIso.slice(0, 4)), Number(dueIso.slice(5, 7)) - 1, Number(dueIso.slice(8, 10)));
  const now = Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)));
  return Math.round((due - now) / DAY_MS);
}

export type Urgency = "passed" | "soon" | "later";

/** Passed, within the next 3 days, or further away. */
export function urgencyOf(days: number): Urgency {
  if (days < 0) return "passed";
  return days <= 3 ? "soon" : "later";
}

/** "today", "tomorrow", "in 5 days", "3 days ago", in the reader's language. */
export function formatDaysUntil(days: number, locale: string): string {
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(days, "day");
  } catch {
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(days, "day");
  }
}
