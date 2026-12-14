"use client";

import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";

/** Translated page heading for client-language pages rendered by the server. */
export function PageHeading({ title, hint }: { title: "myDocs" | "settings"; hint?: "settingsHint" }) {
  const { locale, t } = useLanguage();
  return (
    <div lang={locale} dir={languageDirection(locale)}>
      <h1 className="text-3xl font-bold tracking-tight">{t[title]}</h1>
      {hint && <p className="mt-2 max-w-prose text-muted-foreground">{t[hint]}</p>}
    </div>
  );
}
