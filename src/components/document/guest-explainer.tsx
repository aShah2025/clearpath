"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AskQuestion } from "@/components/document/ask-question";
import { DocumentResult } from "@/components/document/document-result";
import type { GuestExplanation } from "@/components/document/types";
import { UploadForm } from "@/components/document/upload-form";
import { useLanguage } from "@/components/language/language-provider";
import { getLanguage, languageDirection } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

const STORAGE_KEY = "clearpath:last-explanation";
const STORAGE_CHANGE = "clearpath:explanation-changed";

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(STORAGE_CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORAGE_CHANGE, onChange);
  };
}

function parseSaved(raw: string | null): GuestExplanation | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as GuestExplanation;
    return value && typeof value.summary === "string" && Array.isArray(value.items) && typeof value.text === "string" &&
      typeof value.fileName === "string" && typeof value.createdAt === "string" && getLanguage(value.targetLanguage)
      ? value
      : null;
  } catch {
    return null;
  }
}

/**
 * The no-account flow: add a document, see the explanation, ask questions.
 * An explanation stays in memory until the person explicitly saves it.
 */
export function GuestExplainer() {
  const { tag } = useLanguage();
  const [explanation, setExplanation] = useState<GuestExplanation | null>(null);
  const [notice, setNotice] = useState<"saved" | "deleted" | "retry" | null>(null);
  const saved = useSyncExternalStore(subscribe, readSaved, () => null);
  const savedExplanation = parseSaved(saved);
  const savedOnDevice = Boolean(explanation && savedExplanation?.createdAt === explanation.createdAt);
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
    setExplanation(next);
    window.scrollTo({ top: 0 });
  }

  function write(value: GuestExplanation): boolean {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      window.dispatchEvent(new Event(STORAGE_CHANGE));
      return true;
    } catch {
      return false;
    }
  }

  function save() {
    if (!explanation) return;
    setNotice(write(explanation) ? "saved" : "retry");
  }

  // Check-offs and the received date are part of the explanation. Once it is
  // saved on this device, keep the saved copy up to date as well.
  function updateProgress(progress: { items: GuestExplanation["items"]; receivedDate: string }) {
    if (!explanation) return;
    const next = { ...explanation, items: progress.items, receivedDate: progress.receivedDate || undefined };
    setExplanation(next);
    if (savedOnDevice) write(next);
  }

  function forget() {
    try {
      if (!explanation || savedOnDevice) {
        window.localStorage.removeItem(STORAGE_KEY);
        window.dispatchEvent(new Event(STORAGE_CHANGE));
      }
      setExplanation(null);
      setNotice("deleted");
    } catch {
      setNotice("retry");
    }
  }

  if (!explanation) {
    return (
      <div lang={locale} dir={languageDirection(locale)}>
        <h1 className="text-3xl font-bold tracking-tight">{t.explain}</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{t.privacy}</p>
        {savedExplanation && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border bg-muted p-4">
            <p className="min-w-0 flex-1 text-sm">
              {t.savedNotice}: <bdi className="font-semibold break-words">{savedExplanation.fileName}</bdi>
            </p>
            <button type="button" onClick={() => show(savedExplanation)} className="min-h-11 rounded-md border bg-background px-3 text-sm font-medium hover:bg-accent">
              {t.open}
            </button>
            <button type="button" onClick={forget} className="min-h-11 rounded-md px-3 text-sm font-medium underline underline-offset-4">
              {t.delete}
            </button>
          </div>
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
          <button type="button" onClick={() => { setExplanation(null); setNotice(null); }} className="min-h-11 rounded-md border px-3 text-sm font-medium hover:bg-accent">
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
