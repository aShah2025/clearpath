"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { getLanguage, preferredLanguage, type LanguageTag } from "@/lib/ai/languages";
import { interfaceCopy } from "@/lib/i18n/copy";

const KEY = "clearpath:preferred-language:v1";
const CHANGE = "clearpath:language-changed";
let temporaryLanguage: LanguageTag | undefined;

function read(): LanguageTag {
  if (temporaryLanguage) return temporaryLanguage;
  try {
    const stored = getLanguage(window.localStorage.getItem(KEY) ?? "");
    if (stored) return stored.tag;
  } catch {
    // The browser may block storage on a shared device.
  }
  return preferredLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

function subscribe(notify: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === KEY || event.key === null) notify();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, notify);
  window.addEventListener("languagechange", notify);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener("languagechange", notify);
  };
}

function choose(tag: LanguageTag) {
  try {
    window.localStorage.setItem(KEY, tag);
    temporaryLanguage = undefined;
  } catch {
    temporaryLanguage = tag;
  }
  window.dispatchEvent(new Event(CHANGE));
}

const LanguageContext = createContext<LanguageTag>("en");
const serverLanguage = (): LanguageTag => "en";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const tag = useSyncExternalStore(subscribe, read, serverLanguage);
  return <LanguageContext.Provider value={tag}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const tag = useContext(LanguageContext);
  return { tag, choose, ...interfaceCopy(tag) };
}
