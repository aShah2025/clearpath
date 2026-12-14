"use client";

import { ExternalLink, Scale, ShieldAlert, ShieldCheck } from "lucide-react";
import { useId, useState } from "react";
import { languageDirection } from "@/lib/ai/languages";
import { fill, interfaceCopy } from "@/lib/i18n/copy";
import { usePreferences } from "@/lib/preferences/device";
import { checkNotice, RULES_CHECKED, SUPPORTED_STATES, type NoticeFacts, type NoticeFinding } from "@/lib/legal/notice-rules";

type NoticeCheckProps = {
  notice: NoticeFacts;
  languageTag: string;
};

const OTHER_STATE = "OTHER";

/** Compares an unpaid-rent notice with the minimum notice its state's law requires. */
export function NoticeCheck({ notice, languageTag }: NoticeCheckProps) {
  const { locale, t } = interfaceCopy(languageTag);
  const selectId = useId();
  const preferences = usePreferences();
  // The notice's own state wins, then the state saved in Settings.
  const [picked, setPicked] = useState<string | null>(null);
  const chosenState = picked ?? (notice.state || preferences.state);
  const check = checkNotice(notice, chosenState === OTHER_STATE ? "ZZ" : chosenState);
  if (check.status === "NOT_A_RENT_NOTICE") return null;

  const checked = check.status === "CHECKED" ? check : null;
  const tone = checked?.problem ? "border-destructive" : checked ? "border-success" : "border-primary";
  const Icon = checked?.problem ? ShieldAlert : checked ? ShieldCheck : Scale;

  function message(finding: NoticeFinding, stateName: string): string {
    switch (finding.code) {
      case "TOO_SHORT":
        return fill(t.rightsTooShort, { given: finding.given, min: finding.min, state: stateName });
      case "MEETS_MINIMUM":
        return fill(t.rightsOk, { given: finding.given, min: finding.min, state: stateName });
      case "DAYS_UNCLEAR":
        return fill(t.rightsDaysUnclear, { min: finding.min, state: stateName });
      case "WEEKENDS_DONT_COUNT":
        return fill(t.rightsWeekends, { state: stateName });
      case "AMOUNT_MISSING":
        return fill(t.rightsAmount, { state: stateName });
    }
  }

  const checkedDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${RULES_CHECKED}T00:00:00Z`),
  );

  return (
    <section
      aria-labelledby="rights-heading"
      lang={locale}
      dir={languageDirection(locale)}
      className={`rounded-lg border-2 ${tone} bg-card p-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rights-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Icon className={`size-5 ${checked?.problem ? "text-destructive" : "text-primary"}`} aria-hidden />
          {t.rightsTitle}
        </h2>
        {checked && (
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              checked.problem ? "bg-destructive text-destructive-foreground" : "bg-success text-success-foreground"
            }`}
          >
            {checked.problem ? t.rightsProblem : t.rightsNoProblem}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{t.rightsHint}</p>

      <div className="mt-3 print:hidden">
        <label htmlFor={selectId} className="block text-sm font-medium">
          {t.rightsPick}
        </label>
        <select
          id={selectId}
          value={chosenState}
          onChange={(event) => setPicked(event.target.value)}
          className="mt-1 min-h-11 w-full max-w-xs rounded-md border border-input bg-background px-3"
        >
          <option value="">—</option>
          {SUPPORTED_STATES.map((rule) => (
            <option key={rule.state} value={rule.state} lang="en">
              {rule.name}
            </option>
          ))}
          <option value={OTHER_STATE}>…</option>
        </select>
      </div>

      <div aria-live="polite">
        {check.status === "STATE_NOT_COVERED" && <p className="mt-3">{t.rightsNotCovered}</p>}
        {checked && (
          <>
            <ul className="mt-3 space-y-2">
              {checked.findings.map((finding) => (
                <li
                  key={finding.code}
                  className={`rounded-md p-3 ${
                    finding.code === "TOO_SHORT" || finding.code === "AMOUNT_MISSING"
                      ? "bg-destructive/10 font-semibold"
                      : "bg-accent"
                  }`}
                >
                  {message(finding, checked.rule.name)}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm">{t.rightsFederal}</p>
            <p className="mt-2 text-sm font-medium">{t.rightsCaution}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              <a
                href={checked.rule.url}
                target="_blank"
                rel="noopener noreferrer"
                lang="en"
                className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4"
              >
                {checked.rule.citation}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>{" "}
              · {fill(t.rightsSource, { date: checkedDate })}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
