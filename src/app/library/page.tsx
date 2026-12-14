import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountDocuments, type AccountDocument } from "@/components/library/account-documents";
import { DeviceLibrary } from "@/components/library/device-library";
import { PageHeading } from "@/components/library/library-heading";
import { getCurrentUser } from "@/lib/auth";
import { listDocuments } from "@/lib/data/documents";
import { accountsEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "My documents" };

type AccountData = { email: string; documents: AccountDocument[] } | null | "error";

/** The signed-in user's own documents (listDocuments scopes by user id). */
async function loadAccount(): Promise<AccountData> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;
    const { documents } = await listDocuments(user.id, { limit: 50 });
    return {
      email: user.email,
      documents: documents.map((document) => ({
        id: document.id,
        title: document.documentType || document.fileName,
        createdAt: document.createdAt.toISOString(),
        ready: document.status === "COMPLETED",
      })),
    };
  } catch (error) {
    console.error("[library] Could not load account documents", error instanceof Error ? error.message : error);
    return "error";
  }
}

async function AccountSection() {
  const account = await loadAccount();
  if (account === "error") return null;
  if (!account) return <AccountDocuments signedIn={false} />;
  return <AccountDocuments signedIn email={account.email} documents={account.documents} />;
}

export default function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10">
      <PageHeading title="myDocs" />
      {accountsEnabled() && (
        <Suspense fallback={null}>
          <AccountSection />
        </Suspense>
      )}
      <DeviceLibrary />
    </div>
  );
}
