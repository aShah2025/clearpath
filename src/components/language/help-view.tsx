"use client";

import Link from "next/link";
import { LegalHelp } from "@/components/document/legal-help";
import { LanguagePicker } from "@/components/language/language-picker";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";

export function HelpView() {
  const { tag, locale, t } = useLanguage();
  return (
    <div lang={locale} dir={languageDirection(locale)} className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">{t.help}</h1>
      <LanguagePicker shortcuts />
      <LegalHelp languageTag={tag} />
      <Link href="/explain" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-foreground">{t.explain}</Link>
    </div>
  );
}
