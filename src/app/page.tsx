"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Languages,
  ListChecks,
  Lock,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { LanguagePicker } from "@/components/language/language-picker";
import { useLanguage } from "@/components/language/language-provider";
import { getLanguage, languageDirection, TARGET_LANGUAGES } from "@/lib/ai/languages";

const STEPS = [
  { icon: Camera, title: "Snap a photo", body: "Take a picture of the notice, court paper, or letter. Or paste the text." },
  { icon: ListChecks, title: "See what it means", body: "A short, plain summary in your language, and what to do first." },
  { icon: CalendarCheck, title: "Never miss the date", body: "Every deadline, days left, calendar reminders, and free help nearby." },
] as const;

const TRUST = [
  {
    icon: ShieldCheck,
    title: "Proof from your paper",
    body: "Every step shows the exact words from your document it came from. ClearPath checks they are really there.",
  },
  {
    icon: AlertTriangle,
    title: "Unclear dates are flagged",
    body: "If a deadline's wording can't be found in your document, ClearPath tells you to check the paper instead of guessing.",
  },
  {
    icon: Lock,
    title: "No account, nothing stored",
    body: "Your document is read and explained, then it stays only on your phone. Delete it with one tap.",
  },
] as const;

const PERKS = [
  { icon: Languages, label: `${TARGET_LANGUAGES.length} languages, including right-to-left` },
  { icon: Volume2, label: "Reads every explanation out loud" },
  { icon: CalendarCheck, label: "Calendar reminders before each deadline" },
] as const;

/** A small, static picture of a result, so visitors see the idea before they try it. */
function BeforeAfter() {
  return (
    <div lang="en" dir="ltr" className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]" aria-hidden>
      <div className="rotate-[-1.5deg] rounded-xl border bg-card p-4 font-mono text-[11px] leading-snug text-muted-foreground shadow-sm">
        <p className="font-bold text-foreground">FIVE-DAY NOTICE TO PAY RENT OR QUIT</p>
        <p className="mt-2">
          YOU ARE HEREBY NOTIFIED that rent in the amount of $1,350.00 is past due. Pursuant to applicable statute,
          within FIVE (5) DAYS of service of this notice you must pay said amount in full or vacate and surrender
          possession of the premises. Failure to do so will result in the commencement of unlawful detainer
          proceedings…
        </p>
      </div>
      <div className="flex justify-center text-primary">
        <ArrowRight className="hidden size-8 sm:block" />
        <ArrowDown className="size-8 sm:hidden" />
      </div>
      <div className="overflow-hidden rounded-xl border-2 border-primary/30 bg-card shadow-md">
        <div className="bg-primary px-3 py-2 text-primary-foreground">
          <p className="text-[11px] font-semibold tracking-wide uppercase">At a glance</p>
          <p className="font-bold">Eviction notice: pay rent or move out</p>
        </div>
        <div className="space-y-2 p-3 text-sm">
          <p>
            <span className="text-muted-foreground">Next deadline </span>
            <span className="rounded bg-warning px-1.5 py-0.5 text-xs font-semibold text-warning-foreground">in 5 days</span>
          </p>
          <p className="font-semibold">Do this first: pay $1,350 or call free legal aid today</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <CheckCircle2 className="size-3.5 text-success" /> Found in your document
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { tag, locale, t } = useLanguage();
  const direction = languageDirection(locale);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:py-14">
      <section aria-labelledby="hero-heading" lang={locale} dir={direction} className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <p lang="en" dir="ltr" className="inline-flex flex-wrap items-center gap-x-2 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
            Free · No account · {TARGET_LANGUAGES.length} languages
          </p>
          <h1 id="hero-heading" className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {t.headline}
          </h1>
          <p className="max-w-prose text-lg text-muted-foreground">{t.introduction}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/explain"
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-lg font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              <Camera className="size-5" aria-hidden /> {t.explain}
            </Link>
            <Link href="/demo" className="inline-flex min-h-14 items-center justify-center rounded-xl border-2 px-6 font-semibold hover:bg-accent">
              {t.example}
            </Link>
          </div>
          <details className="group rounded-xl border bg-muted/50 px-4 py-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium">
              <Languages className="size-5 text-primary" aria-hidden />
              <span>{t.language}:</span>
              <bdi lang={tag} className="font-semibold">{getLanguage(tag)?.name}</bdi>
              <span className="ms-auto text-sm text-primary underline underline-offset-4">{t.change}</span>
            </summary>
            <div className="pt-2 pb-2">
              <LanguagePicker shortcuts />
            </div>
          </details>
        </div>
        <BeforeAfter />
      </section>

      <section aria-labelledby="how-heading" lang="en" dir="ltr" className="mt-16">
        <h2 id="how-heading" className="text-2xl font-bold">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className="rounded-xl border bg-card p-5">
              <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-3 text-sm font-semibold text-primary">Step {index + 1}</p>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="trust-heading" lang="en" dir="ltr" className="mt-16 rounded-2xl bg-muted p-5 sm:p-8">
        <h2 id="trust-heading" className="text-2xl font-bold">Why you can trust it</h2>
        <p className="mt-1 max-w-prose text-muted-foreground">
          AI can get things wrong. ClearPath is built so you can check every important detail yourself.
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {TRUST.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-xl bg-card p-5">
              <Icon className="size-7 text-primary" aria-hidden />
              <h3 className="mt-2 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="perks-heading" lang="en" dir="ltr" className="mt-16">
        <h2 id="perks-heading" className="sr-only">Made for real life</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {PERKS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 rounded-xl border p-4 font-medium">
              <Icon className="size-6 shrink-0 text-primary" aria-hidden /> {label}
            </li>
          ))}
        </ul>
      </section>

      <section lang={locale} dir={direction} className="mt-16 rounded-2xl bg-primary px-5 py-8 text-center text-primary-foreground sm:px-10">
        <h2 className="text-2xl font-bold text-balance">{t.headline}</h2>
        <Link
          href="/explain"
          className="mt-5 inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-background px-6 text-lg font-semibold text-foreground hover:bg-accent"
        >
          <Camera className="size-5" aria-hidden /> {t.explain}
        </Link>
      </section>
    </div>
  );
}
