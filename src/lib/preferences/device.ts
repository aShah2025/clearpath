"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PREFERENCES, parsePreferences, type Preferences } from "@/lib/preferences/schema";

const KEY = "clearpath:preferences:v1";
const CHANGE = "clearpath:preferences-changed";

let cachedRaw: string | null | undefined;
let cachedValue: Preferences = DEFAULT_PREFERENCES;

function read(): Preferences {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked on a shared or private device.
  }
  // useSyncExternalStore needs the same object back while nothing changed.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedValue = raw ? parsePreferences(JSON.parse(raw)) : DEFAULT_PREFERENCES;
    } catch {
      cachedValue = DEFAULT_PREFERENCES;
    }
  }
  return cachedValue;
}

function subscribe(notify: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === KEY || event.key === null) notify();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, notify);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(CHANGE, notify);
  };
}

/** Saves settings on this device. Returns false when the browser blocks storage. */
export function saveDevicePreferences(next: Preferences): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(parsePreferences(next)));
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch {
    return false;
  }
}

/** Removes settings from this device. */
export function clearDevicePreferences(): void {
  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(CHANGE));
  } catch {
    // Nothing to clear.
  }
}

const serverSnapshot = () => DEFAULT_PREFERENCES;

/** The person's settings on this device; defaults during server rendering. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
