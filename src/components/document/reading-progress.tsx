"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type ReadingProgressProps = {
  steps: [string, string, string];
  hint: string;
};

/** Seconds after which each step is shown as started. The server does all three in one request. */
const STARTS = [0, 10, 25];

/**
 * What is happening during the wait, so a minute feels like progress rather
 * than a frozen page. The timing is approximate: the list advances on a
 * timer, and the result replaces it as soon as it arrives.
 */
export function ReadingProgress({ steps, hint }: ReadingProgressProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const current = STARTS.filter((start) => seconds >= start).length - 1;

  return (
    <div className="rounded-xl border-2 border-primary/30 bg-accent p-4">
      <ol className="space-y-3">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step} className={cn("flex items-center gap-3", !done && !active && "text-muted-foreground")}>
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                  done && "border-success bg-success text-success-foreground",
                  active && "border-primary",
                )}
                aria-hidden
              >
                {done ? (
                  <Check className="size-4" />
                ) : active ? (
                  <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" />
                ) : (
                  index + 1
                )}
              </span>
              <span className={cn("font-medium", active && "font-semibold")}>{step}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm">{hint}</p>
    </div>
  );
}
