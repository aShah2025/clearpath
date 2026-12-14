import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AskQuestion } from "@/components/document/ask-question";
import { DocumentActions } from "@/components/document/document-actions";
import { DocumentResult } from "@/components/document/document-result";
import { ProcessingStatus } from "@/components/document/processing-status";
import { getCurrentUser } from "@/lib/auth";
import { canRetryDocument, getDocument, type DocumentDetail } from "@/lib/data/documents";
import { accountsEnabled } from "@/lib/env";
import { NotFoundError } from "@/lib/errors";
import { parseNoticeFacts } from "@/lib/legal/notice-rules";

export const metadata: Metadata = { title: "Your document" };

type Params = PageProps<"/documents/[id]">["params"];

async function loadDocument(userId: string, id: string): Promise<DocumentDetail> {
  try {
    return await getDocument(userId, id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

/** Key facts stored as JSON; anything malformed is skipped. */
function parseKeyFacts(value: unknown): { label: string; value: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((fact) =>
    fact && typeof fact === "object" && typeof fact.label === "string" && typeof fact.value === "string"
      ? [{ label: fact.label, value: fact.value }]
      : [],
  );
}

async function DocumentContent({ params }: { params: Params }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const { id } = await params;
  const document = await loadDocument(user.id, id);
  const finished = document.status === "COMPLETED" && document.plainSummary;
  const canRetry = canRetryDocument(document);

  return (
    <>
      <h1 className="mt-2 text-2xl font-bold tracking-tight break-words">{document.fileName}</h1>
      <div className="mt-6 space-y-8">
        {finished ? (
          <>
            <DocumentResult
              // A new key after a re-read resets check-offs and the received date.
              key={document.updatedAt.toISOString()}
              summary={document.plainSummary!}
              overview={{
                documentType: document.documentType,
                keyFacts: parseKeyFacts(document.keyFacts),
                callScript: document.callScript,
                notice: parseNoticeFacts(document.noticeFacts),
              }}
              languageTag={document.targetLanguage}
              sourceLanguage={document.detectedLanguage}
              persist
              letterSource={{ kind: "document", documentId: document.id }}
              items={document.actionItems.map((item) => ({
                ...item,
                dueDate: item.dueDate?.toISOString() ?? null,
              }))}
            />
            <AskQuestion source={{ kind: "document", documentId: document.id }} languageTag={document.targetLanguage} />
          </>
        ) : document.status === "PROCESSING" && !canRetry ? (
          <ProcessingStatus />
        ) : (
          <p role="status" className="rounded-lg border bg-muted p-4">
            We couldn&apos;t read this document yet. Try again, or add a clearer photo.
          </p>
        )}
        <DocumentActions documentId={document.id} canRetry={canRetry} />
      </div>
    </>
  );
}

export default function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  if (!accountsEnabled()) redirect("/explain");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link href="/dashboard" className="text-sm font-medium text-primary underline underline-offset-4">
        Back to my documents
      </Link>
      <Suspense fallback={<p className="mt-6">Loading your document...</p>}>
        <DocumentContent params={params} />
      </Suspense>
    </div>
  );
}
