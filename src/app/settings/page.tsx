import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/library/library-heading";
import { SettingsForm } from "@/components/preferences/settings-form";
import { getCurrentUser } from "@/lib/auth";
import { getPreferences } from "@/lib/data/preferences";
import { accountsEnabled } from "@/lib/env";
import type { Preferences } from "@/lib/preferences/schema";

export const metadata: Metadata = { title: "Settings" };

/** The signed-in user's own settings, or null when signed out or unavailable. */
async function loadAccount(): Promise<{ email: string; preferences: Preferences } | null> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;
    return { email: user.email, preferences: await getPreferences(user.id) };
  } catch (error) {
    console.error("[settings] Could not load account settings", error instanceof Error ? error.message : error);
    return null;
  }
}

async function AccountSettings() {
  const account = await loadAccount();
  return <SettingsForm account={account ?? undefined} />;
}

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <PageHeading title="settings" />
      {accountsEnabled() ? (
        <Suspense fallback={<SettingsForm />}>
          <AccountSettings />
        </Suspense>
      ) : (
        <SettingsForm />
      )}
    </div>
  );
}
