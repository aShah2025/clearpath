"use client";

import { Cloud, LogIn } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/language/language-provider";

export type AccountDocument = {
  id: string;
  title: string;
  createdAt: string;
  ready: boolean;
};

type AccountDocumentsProps =
  | { signedIn: true; email: string; documents: AccountDocument[] }
  | { signedIn: false };

/** Documents kept in the person's account, or an invitation to create one. */
export function AccountDocuments(props: AccountDocumentsProps) {
  const { locale, t } = useLanguage();

  if (!props.signedIn) {
    return (
      <section aria-labelledby="account-heading" className="rounded-lg border-2 border-primary bg-accent p-4">
        <h2 id="account-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Cloud className="size-5 text-primary" aria-hidden /> {t.accountPitchTitle}
        </h2>
        <p className="mt-1">{t.accountPitch}</p>
        <Link href="/sign-in" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground">
          <LogIn className="size-4" aria-hidden /> {t.signIn}
        </Link>
      </section>
    );
  }

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  return (
    <section aria-labelledby="account-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="account-heading" className="flex items-center gap-2 text-xl font-semibold">
          <Cloud className="size-5 text-primary" aria-hidden /> {t.inAccount}
        </h2>
        <Link href="/documents/new" className="inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent">
          {t.addToAccount}
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        <bdi>{props.email}</bdi> · <Link href="/dashboard" className="font-medium text-primary underline underline-offset-4">{t.openAccount}</Link>
      </p>
      {props.documents.length === 0 ? (
        <p className="mt-3 text-muted-foreground">{t.libraryEmpty}</p>
      ) : (
        <ul className="mt-3 divide-y rounded-lg border">
          {props.documents.map((document) => (
            <li key={document.id}>
              <Link href={`/documents/${document.id}`} className="flex min-h-14 items-center justify-between gap-3 p-3 hover:bg-accent">
                <bdi className="min-w-0 truncate font-medium">{document.title}</bdi>
                <time dateTime={document.createdAt} className="shrink-0 text-sm text-muted-foreground">
                  {dateFormat.format(new Date(document.createdAt))}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
