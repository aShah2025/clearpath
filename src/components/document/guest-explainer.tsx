"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AskQuestion } from "@/components/document/ask-question";
import { DocumentResult } from "@/components/document/document-result";
import type { GuestExplanation } from "@/components/document/types";
import { UploadForm } from "@/components/document/upload-form";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";
import { removeFromLibrary, saveToLibrary, useLibrary } from "@/lib/library/device";
import { usePreferences } from "@/lib/preferences/device";

const OPEN_PREFIX = "#open=";

function readHash(): string {
  return window.location.hash;
}

function subscribeHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** Link that opens a saved explanation on the explain page. */
export function openSavedHref(createdAt: string): string {
  return `/explain${OPEN_PREFIX}${encodeURIComponent(createdAt)}`;
}

function clearOpenHash() {
  if (!window.location.hash.startsWith(OPEN_PREFIX)) return;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/**
 * The no-account flow: add a document, see the explanation, ask questions.
 * An explanation stays in memory until the person explicitly saves it.
 */
export function GuestExplainer() {
  const { tag } = useLanguage();
  const [current, setCurrent] = useState<GuestExplanation | null>(null);
  const [notice, setNotice] = useState<"saved" | "deleted" | "retry" | null>(null);
  const library = useLibrary();
  const preferences = usePreferences();
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const openId = hash.startsWith(OPEN_PREFIX) ? decodeURIComponent(hash.slice(OPEN_PREFIX.length)) : null;
  // A saved explanation opened from "My documents" shows its latest saved copy.
  const explanation = current ?? (openId ? (library.find((entry) => entry.createdAt === openId) ?? null) : null);
  const savedOnDevice = Boolean(explanation && library.some((entry) => entry.createdAt === explanation.createdAt));
  const { locale, t } = interfaceCopy(explanation?.targetLanguage ?? tag);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  // The result replaces the form, which would drop keyboard and screen reader
  // focus; move it to the result heading so it is read out. Only when a new
  // explanation opens, not when a step is checked off.
  const openedAt = explanation?.createdAt;
  useEffect(() => {
    if (openedAt) resultHeading.current?.focus();
  }, [openedAt]);

  function show(next: GuestExplanation) {
    setNotice(null);
    setCurrent(next);
    if (preferences.autoSave && !saveToLibrary(next)) setNotice("retry");
    window.scrollTo({ top: 0 });
  }

  function save() {
    if (!explanation) return;
    setNotice(saveToLibrary(explanation) ? "saved" : "retry");
  }

  // Check-offs and the received date are part of the explanation. Once it is
  // saved on this device, keep the saved copy up to date as well.
  function updateProgress(progress: { items: GuestExplanation["items"]; receivedDate: string }) {
    if (!explanation) return;
    const next = { ...explanation, items: progress.items, receivedDate: progress.receivedDate || undefined };
    setCurrent(next);
    if (savedOnDevice) saveToLibrary(next);
  }

  function close() {
    setCurrent(null);
    setNotice(null);
    clearOpenHash();
  }

  function forget() {
    if (explanation && savedOnDevice && !removeFromLibrary(explanation.createdAt)) {
      setNotice("retry");
      return;
    }
    setCurrent(null);
    clearOpenHash();
    setNotice("deleted");
  }

  if (!explanation) {
    return (
      <div lang={locale} dir={languageDirection(locale)}>
        <h1 className="text-3xl font-bold tracking-tight">{t.explain}</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{t.privacy}</p>
        {library.length > 0 && (
          <section aria-labelledby="recent-heading" className="mt-6 rounded-lg border bg-muted p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="recent-heading" className="font-semibold">{t.myDocs}</h2>
              <Link href="/library" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4">
                {t.seeAll} ({library.length})
              </Link>
            </div>
            <ul className="mt-2 space-y-2">
              {library.slice(0, 3).map((entry) => (
                <li key={entry.createdAt}>
                  <a
                    href={openSavedHref(entry.createdAt)}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 hover:bg-accent"
                  >
                    <bdi className="min-w-0 truncate font-medium">{entry.documentType || entry.fileName}</bdi>
                    <span className="shrink-0 text-sm text-primary">{t.open}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {notice && (
          <p role="status" className="mt-4 text-sm font-medium">
            {t[notice]}
          </p>
        )}
        <UploadForm variant="guest" onExplained={show} />
        <Link href="/help" className="mt-5 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">{t.help}</Link>
      </div>
    );
  }

  return (
    <div lang={locale} dir={languageDirection(locale)} className="space-y-6">
      <h1 ref={resultHeading} tabIndex={-1} className="text-3xl font-bold tracking-tight focus:outline-none">
        {t.explain}
      </h1>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="min-w-0 text-sm text-muted-foreground">
          <bdi className="font-semibold text-foreground break-words">{explanation.documentType || explanation.fileName}</bdi>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={close} className="min-h-11 rounded-md border px-3 text-sm font-medium hover:bg-accent">
            {t.another}
          </button>
          <button type="button" onClick={save} disabled={savedOnDevice} className="min-h-11 rounded-md border px-3 text-sm font-medium hover:bg-accent disabled:opacity-60">
            {savedOnDevice ? t.saved : t.save}
          </button>
          <button type="button" onClick={forget} className="min-h-11 rounded-md border px-3 text-sm font-medium text-destructive hover:bg-accent">
            {t.delete}
          </button>
        </div>
      </div>
      {notice && <p role="status" className="text-sm print:hidden">{t[notice]}</p>}
      <DocumentResult
        key={explanation.createdAt}
        summary={explanation.summary}
        overview={explanation}
        items={explanation.items}
        languageTag={explanation.targetLanguage}
        sourceLanguage={explanation.detectedLanguage}
        persist={false}
        letterSource={{ kind: "text", text: explanation.text, targetLanguage: explanation.targetLanguage }}
        initialReceivedDate={explanation.receivedDate}
        onProgress={updateProgress}
      />
      <AskQuestion
        key={`ask-${explanation.createdAt}`}
        source={{ kind: "text", text: explanation.text, targetLanguage: explanation.targetLanguage }}
        languageTag={explanation.targetLanguage}
      />
    </div>
  );
}
