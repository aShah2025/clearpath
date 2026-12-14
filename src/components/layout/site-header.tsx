"use client";

import { Camera, FolderOpen, LifeBuoy, Route, Settings } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";

type SiteHeaderProps = {
  appName: string;
};

const LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-foreground underline-offset-4 hover:underline";

export function SiteHeader({ appName }: SiteHeaderProps) {
  const { locale, t } = useLanguage();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur print:hidden">
      <div className="mx-auto flex min-h-16 w-full max-w-4xl items-center justify-between gap-2 px-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md text-lg font-bold tracking-tight text-foreground">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Route className="size-5" aria-hidden />
          </span>
          {appName}
        </Link>
        <nav lang={locale} dir={languageDirection(locale)}>
          <ul className="flex items-center gap-1 text-sm">
            <li className="hidden sm:block">
              <Link href="/demo" className={LINK_CLASS}>{t.example}</Link>
            </li>
            <li>
              <Link href="/help" className={LINK_CLASS} aria-label={t.help}>
                <LifeBuoy className="size-5" aria-hidden />
                <span className="hidden md:inline">{t.help}</span>
              </Link>
            </li>
            <li>
              <Link href="/library" className={LINK_CLASS} aria-label={t.myDocs}>
                <FolderOpen className="size-5" aria-hidden />
                <span className="hidden md:inline">{t.myDocs}</span>
              </Link>
            </li>
            <li>
              <Link href="/settings" className={LINK_CLASS} aria-label={t.settings}>
                <Settings className="size-5" aria-hidden />
              </Link>
            </li>
            <li>
              <Link
                href="/explain"
                aria-label={t.explain}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Camera className="size-5 sm:size-4" aria-hidden />
                <span className="hidden sm:inline">{t.explain}</span>
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
