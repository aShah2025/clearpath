"use client";

import { useSyncExternalStore } from "react";
import type { GuestExplanation } from "@/components/document/types";
import { getLanguage } from "@/lib/ai/languages";

/*
 * Explanations saved on this device (no account). Newest first, at most
 * MAX_SAVED. Each entry is keyed by its createdAt timestamp.
 */

const KEY = "clearpath:library:v1";
const LEGACY_KEY = "clearpath:last-explanation";
const CHANGE = "clearpath:library-changed";
export const MAX_SAVED = 25;

/** True for a stored value with everything the result screen needs. */
export function isExplanation(value: unknown): value is GuestExplanation {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<GuestExplanation>;
  return (
    typeof entry.summary === "string" &&
    Array.isArray(entry.items) &&
    typeof entry.text === "string" &&
    typeof entry.fileName === "string" &&
    typeof entry.createdAt === "string" &&
    typeof entry.targetLanguage === "string" &&
    Boolean(getLanguage(entry.targetLanguage))
  );
}

/** Parses the stored list, dropping malformed entries. Exported for tests. */
export function parseLibrary(raw: string | null, legacyRaw: string | null = null): GuestExplanation[] {
  const entries: unknown[] = [];
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) entries.push(...parsed);
  } catch {
    // Corrupt storage: start over rather than break the page.
  }
  try {
    // Before the library, one explanation was saved under its own key.
    if (legacyRaw) entries.push(JSON.parse(legacyRaw));
  } catch {
    // Ignore a corrupt legacy entry.
  }
  const seen = new Set<string>();
  return entries
    .filter(isExplanation)
    .filter((entry) => !seen.has(entry.createdAt) && Boolean(seen.add(entry.createdAt)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_SAVED);
}

let cachedKey: string | undefined;
let cachedValue: GuestExplanation[] = [];
const EMPTY: GuestExplanation[] = [];

function readRaw(): { raw: string | null; legacy: string | null } {
  try {
    return { raw: window.localStorage.getItem(KEY), legacy: window.localStorage.getItem(LEGACY_KEY) };
  } catch {
    return { raw: null, legacy: null };
  }
}

function read(): GuestExplanation[] {
  const { raw, legacy } = readRaw();
  const key = `${raw}\u0000${legacy}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedValue = parseLibrary(raw, legacy);
  }
  return cachedValue;
}

function subscribe(notify: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === KEY || event.key === LEGACY_KEY || event.key === null) notify();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, notify);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(CHANGE, notify);
  };
}

function write(entries: GuestExplanation[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_SAVED)));
    window.localStorage.removeItem(LEGACY_KEY);
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch {
    return false;
  }
}

/** Adds or updates an explanation in the device library. */
export function saveToLibrary(entry: GuestExplanation): boolean {
  const others = read().filter((saved) => saved.createdAt !== entry.createdAt);
  return write([entry, ...others].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

/** Deletes one saved explanation. */
export function removeFromLibrary(createdAt: string): boolean {
  return write(read().filter((saved) => saved.createdAt !== createdAt));
}

/** Deletes every saved explanation on this device. */
export function clearLibrary(): boolean {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(LEGACY_KEY);
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch {
    return false;
  }
}

const serverSnapshot = () => EMPTY;

/** Explanations saved on this device, newest first. */
export function useLibrary(): GuestExplanation[] {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
