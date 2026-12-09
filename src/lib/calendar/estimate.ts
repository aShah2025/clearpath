const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Estimates a deadline counted from the day a notice was received: the day of
 * receipt is not counted, and business days skip Saturdays and Sundays (not
 * holidays). Returns an ISO timestamp at midnight UTC, or null for a bad date.
 *
 * Counting rules differ by state and court, so callers must present the
 * result as an estimate to confirm.
 */
export function estimateDueDate(received: string, days: number, businessDays: boolean): string | null {
  const match = ISO_DATE.exec(received);
  if (!match || !Number.isInteger(days) || days < 1 || days > 365) return null;

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.toISOString().slice(0, 10) !== received) return null;

  if (!businessDays) {
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString();
  }

  let remaining = days;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) remaining--;
  }
  return date.toISOString();
}
