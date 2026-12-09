"use client";

import { Languages, Search } from "lucide-react";
import { useId, useState } from "react";
import { useLanguage } from "@/components/language/language-provider";
import { COMMON_LANGUAGES, getLanguage, searchLanguages, TARGET_LANGUAGES, type Language } from "@/lib/ai/languages";

const COMMON_TAGS = new Set(COMMON_LANGUAGES.map(({ tag }) => tag));
const OTHER_LANGUAGES = TARGET_LANGUAGES.filter(({ tag }) => !COMMON_TAGS.has(tag));
const SHORTCUTS = ["en", "es", "zh", "vi", "pt", "ht", "ar", "pa"].flatMap((tag) => getLanguage(tag) ?? []);

function option({ tag, name, englishName }: Language) {
  return <option key={tag} value={tag} lang={tag}>{name === englishName ? name : `${name} — ${englishName}`}</option>;
}

export function LanguagePicker({ shortcuts = false }: { shortcuts?: boolean }) {
  const { tag, choose, t } = useLanguage();
  const [query, setQuery] = useState("");
  const id = useId();
  const current = getLanguage(tag)!;
  const searching = Boolean(query.trim());
  const matches = searching ? searchLanguages(query) : TARGET_LANGUAGES;

  function select(language: Language) {
    choose(language.tag);
    setQuery("");
  }

  return (
    <fieldset className="min-w-0 rounded-xl border bg-muted/60 px-4 pb-4 pt-2">
      <legend className="px-2 font-semibold">
        <span className="inline-flex items-center gap-2"><Languages className="size-4 text-primary" aria-hidden />{t.language} · {TARGET_LANGUAGES.length}</span>
      </legend>
      {shortcuts && (
        <div className="mb-3 flex flex-wrap gap-2">
          {SHORTCUTS.map((language) => (
            <button key={language.tag} type="button" lang={language.tag} dir="auto" aria-pressed={tag === language.tag}
              onClick={() => select(language)} className="min-h-11 rounded-md border bg-background px-3 text-sm font-medium hover:bg-accent aria-pressed:border-primary aria-pressed:bg-accent">
              {language.name}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <label htmlFor={`${id}-search`} className="sr-only">{t.search}</label>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-3.5 size-4 text-muted-foreground" aria-hidden />
          <input id={`${id}-search`} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} placeholder={t.search}
            autoComplete="off" dir="auto" className="min-h-11 w-full rounded-md border border-input bg-background pe-3 ps-9" />
        </div>
        <label htmlFor={id} className="sr-only">{t.language}</label>
        <select id={id} value={tag} onChange={(event) => { const next = getLanguage(event.target.value); if (next) select(next); }}
          className="min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3">
          {searching ? (
            <>{!matches.some((language) => language.tag === tag) && option(current)}{matches.map(option)}</>
          ) : (
            <><optgroup label={t.common}>{COMMON_LANGUAGES.map(option)}</optgroup><optgroup label={t.all}>{OTHER_LANGUAGES.map(option)}</optgroup></>
          )}
        </select>
      </div>
      {searching && matches.length === 0 && <p role="status" className="mt-2 text-sm">{t.noMatches}</p>}
    </fieldset>
  );
}
