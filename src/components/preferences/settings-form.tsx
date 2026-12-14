"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LanguagePicker } from "@/components/language/language-picker";
import { useLanguage } from "@/components/language/language-provider";
import { languageDirection } from "@/lib/ai/languages";
import { SUPPORTED_STATES } from "@/lib/legal/notice-rules";
import { clearLibrary } from "@/lib/library/device";
import { clearDevicePreferences, saveDevicePreferences, usePreferences } from "@/lib/preferences/device";
import type { Preferences } from "@/lib/preferences/schema";

type SettingsFormProps = {
  /** Present when signed in: settings are also saved to the account. */
  account?: { email: string; preferences: Preferences };
};

const INPUT = "mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3";

/** Device settings, also synced to the account when signed in. */
export function SettingsForm({ account }: SettingsFormProps) {
  const { locale, t } = useLanguage();
  const device = usePreferences();
  const ids = { state: useId(), name: useId(), address: useId(), phone: useId(), email: useId() };
  const [draft, setDraft] = useState<Preferences | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pulled = useRef(false);

  // Signed in: the account's settings win over this device's, once per visit.
  useEffect(() => {
    if (account && !pulled.current) {
      pulled.current = true;
      saveDevicePreferences(account.preferences);
    }
  }, [account]);

  const values = draft ?? device;

  function change<Key extends keyof Preferences>(key: Key, value: Preferences[Key]) {
    setDraft({ ...values, [key]: value });
    setStatus(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (!saveDevicePreferences(values)) throw new Error("storage");
      if (account) {
        const response = await fetch("/api/preferences", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(values),
        });
        if (!response.ok) throw new Error("account");
      }
      setDraft(null);
      setStatus(account ? t.prefSavedAccount : t.prefSaved);
    } catch {
      setStatus(t.retry);
    } finally {
      setSaving(false);
    }
  }

  function eraseDevice() {
    if (!window.confirm(t.eraseDevice)) return;
    clearLibrary();
    clearDevicePreferences();
    setDraft(null);
    setStatus(t.deletedAll);
  }

  return (
    <div className="space-y-8" lang={locale} dir={languageDirection(locale)}>
      <p className="rounded-md bg-accent p-3 text-sm">{account ? t.settingsSynced : t.settingsHint}</p>

      <section aria-labelledby="language-heading">
        <h2 id="language-heading" className="text-xl font-semibold">{t.language}</h2>
        <div className="mt-2">
          <LanguagePicker shortcuts />
        </div>
      </section>

      <form onSubmit={submit} className="space-y-8">
        <section aria-labelledby="state-heading">
          <h2 id="state-heading" className="text-xl font-semibold">{t.prefState}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.prefStateHint}</p>
          <label htmlFor={ids.state} className="sr-only">{t.prefState}</label>
          <select id={ids.state} value={values.state} onChange={(event) => change("state", event.target.value)} className={`${INPUT} max-w-xs`}>
            <option value="">—</option>
            {SUPPORTED_STATES.map((rule) => (
              <option key={rule.state} value={rule.state} lang="en">{rule.name}</option>
            ))}
          </select>
        </section>

        <section aria-labelledby="letter-details-heading">
          <h2 id="letter-details-heading" className="text-xl font-semibold">{t.prefLetter}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.prefLetterHint}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={ids.name} className="text-sm font-medium">{t.prefName}</label>
              <input id={ids.name} value={values.name} onChange={(event) => change("name", event.target.value)} maxLength={120} autoComplete="name" dir="auto" className={INPUT} />
            </div>
            <div>
              <label htmlFor={ids.phone} className="text-sm font-medium">{t.prefPhone}</label>
              <input id={ids.phone} type="tel" value={values.phone} onChange={(event) => change("phone", event.target.value)} maxLength={40} autoComplete="tel" className={INPUT} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={ids.address} className="text-sm font-medium">{t.prefAddress}</label>
              <input id={ids.address} value={values.address} onChange={(event) => change("address", event.target.value)} maxLength={300} autoComplete="street-address" dir="auto" className={INPUT} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={ids.email} className="text-sm font-medium">{t.prefEmail}</label>
              <input id={ids.email} type="email" value={values.email} onChange={(event) => change("email", event.target.value)} maxLength={200} autoComplete="email" className={INPUT} />
            </div>
          </div>
        </section>

        <section aria-labelledby="display-heading" className="space-y-3">
          <h2 id="display-heading" className="text-xl font-semibold">{t.prefDisplay}</h2>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={values.largeText} onChange={(event) => change("largeText", event.target.checked)} className="size-5 shrink-0" />
            {t.prefLarge}
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={values.autoSave} onChange={(event) => change("autoSave", event.target.checked)} className="size-5 shrink-0" />
            {t.prefAutoSave}
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" aria-disabled={saving} className="min-h-11 rounded-md bg-primary px-5 font-semibold text-primary-foreground">
            {t.prefSave}
          </button>
          <p role="status" className="text-sm font-medium">{status ?? ""}</p>
        </div>
      </form>

      <section aria-labelledby="erase-heading" className="rounded-lg border border-destructive/50 p-4">
        <h2 id="erase-heading" className="font-semibold">{t.eraseTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.eraseHint}</p>
        <button type="button" onClick={eraseDevice} className="mt-3 min-h-11 rounded-md border border-destructive px-4 text-sm font-semibold text-destructive hover:bg-accent">
          {t.eraseDevice}
        </button>
      </section>
    </div>
  );
}
