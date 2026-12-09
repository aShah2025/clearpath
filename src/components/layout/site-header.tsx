"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";

type SiteHeaderProps = {
  appName: string;
  /** Shows "My documents" only when accounts are configured. */
  showAccount: boolean;
};

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-md px-2 text-foreground underline-offset-4 hover:underline";

export function SiteHeader({ appName, showAccount }: SiteHeaderProps) {
  const { locale, t } = useLanguage();
  return (
    <header className="border-b bg-background print:hidden">
      <div className="mx-auto flex min-h-16 w-full max-w-3xl flex-wrap items-center justify-between gap-x-4 px-4">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md text-lg font-semibold tracking-tight text-foreground">
          {appName}
        </Link>
        <nav lang={locale} dir={languageDirection(locale)}>
          <ul className="flex flex-wrap items-center gap-1 text-sm font-medium">
            <li>
              <Link href="/explain" className={LINK_CLASS}>
                {t.explain}
              </Link>
            </li>
            <li>
              <Link href="/demo" className={LINK_CLASS}>
                {t.example}
              </Link>
            </li>
            <li><Link href="/help" className={LINK_CLASS}>{t.help}</Link></li>
            {showAccount && (
              <li>
                <Link href="/dashboard" className={LINK_CLASS} lang="en">
                  My documents
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
