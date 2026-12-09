"use client";

import { CalendarPlus } from "lucide-react";
import { buildIcs, type CalendarItem } from "@/lib/calendar/ics";

type CalendarButtonProps = {
  items: CalendarItem[];
  label: string;
};

export function CalendarButton({ items, label }: CalendarButtonProps) {
  const dated = items.filter((item) => item.dueDate);
  if (dated.length === 0) return null;

  function download() {
    const url = URL.createObjectURL(new Blob([buildIcs(dated)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "clearpath-deadlines.ics";
    document.body.append(link);
    link.click();
    link.remove();
    // Some browsers start the download after click() returns.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <button
      type="button"
      onClick={download}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent print:hidden"
    >
      <CalendarPlus className="size-4" aria-hidden />
      {label}
    </button>
  );
}
