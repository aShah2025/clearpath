"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How often to check whether the document has been read. */
const POLL_MS = 5_000;
/** Stop checking after this long; the page then offers "Try again". */
const MAX_POLL_MS = 6 * 60_000;

/** Shown while a document is being read. Refreshes the page until it is done. */
export function ProcessingStatus() {
  const router = useRouter();

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - started > MAX_POLL_MS) {
        window.clearInterval(timer);
        return;
      }
      router.refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [router]);

  return (
    <p role="status" className="flex items-center gap-2 rounded-lg border bg-muted p-4">
      <Loader2 className="size-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
      We&apos;re reading this document. This page will update by itself when it&apos;s ready.
    </p>
  );
}
