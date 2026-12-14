import "server-only";
import { Prisma, type DocumentStatus, type Priority } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { parseRecordId } from "@/lib/data/ids";
import type { NoticeFacts } from "@/lib/legal/notice-rules";

/*
 * Tenant-scoped access to documents. Every function takes the owner's userId
 * (from requireUser(), never from request input) and every query filters on
 * it. Route handlers and components must use these functions instead of the
 * raw Prisma client.
 */

const RESOURCE = "Document";

const documentSummarySelect = {
  id: true,
  fileName: true,
  documentType: true,
  status: true,
  targetLanguage: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.DocumentSelect;

const actionItemSelect = {
  id: true,
  title: true,
  description: true,
  dueDate: true,
  consequence: true,
  priority: true,
  position: true,
  isCompleted: true,
  sourceQuote: true,
  deadlineText: true,
  deadlineVerified: true,
  relativeDays: true,
  businessDays: true,
} satisfies Prisma.ActionItemSelect;

const documentDetailSelect = {
  ...documentSummarySelect,
  fileUrl: true,
  plainSummary: true,
  detectedLanguage: true,
  documentType: true,
  keyFacts: true,
  callScript: true,
  noticeFacts: true,
  actionItems: { select: actionItemSelect, orderBy: { position: "asc" } },
} satisfies Prisma.DocumentSelect;

export type DocumentSummary = Prisma.DocumentGetPayload<{ select: typeof documentSummarySelect }>;
export type DocumentDetail = Prisma.DocumentGetPayload<{ select: typeof documentDetailSelect }>;

export type CreateDocumentInput = {
  fileUrl: string;
  fileName: string;
  targetLanguage?: string;
  /** Set for pasted text; files get their text when processed. */
  rawText?: string;
};

export type ActionItemInput = {
  title: string;
  description: string;
  dueDate: Date | null;
  consequence: string;
  priority: Priority;
  sourceQuote: string | null;
  deadlineText: string | null;
  deadlineVerified: boolean;
  relativeDays: number | null;
  businessDays: boolean;
};

export type DocumentAnalysisInput = {
  rawText: string;
  plainSummary: string;
  detectedLanguage: string | null;
  documentType: string | null;
  keyFacts: { label: string; value: string }[];
  callScript: string | null;
  notice: NoticeFacts | null;
  actionItems: ActionItemInput[];
};

const MAX_PAGE_SIZE = 50;

export async function listDocuments(
  userId: string,
  options: { limit?: number; cursor?: string } = {},
): Promise<{ documents: DocumentSummary[]; nextCursor: string | null }> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), MAX_PAGE_SIZE);
  const cursor = options.cursor ? parseRecordId(options.cursor, RESOURCE) : undefined;

  const rows = await getPrisma().document.findMany({
    where: { userId },
    select: documentSummarySelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    // The cursor goes through the compound key so it can only point at a row
    // this user owns.
    ...(cursor && { cursor: { id_userId: { id: cursor, userId } }, skip: 1 }),
  });

  const hasMore = rows.length > limit;
  const documents = hasMore ? rows.slice(0, limit) : rows;
  return { documents, nextCursor: hasMore ? documents[documents.length - 1].id : null };
}

export async function getDocument(userId: string, documentId: string): Promise<DocumentDetail> {
  const id = parseRecordId(documentId, RESOURCE);
  const document = await getPrisma().document.findUnique({
    where: { id_userId: { id, userId } },
    select: documentDetailSelect,
  });
  if (!document) throw new NotFoundError(RESOURCE);
  return document;
}

export async function createDocument(
  userId: string,
  input: CreateDocumentInput,
): Promise<DocumentSummary> {
  return getPrisma().document.create({
    data: {
      userId,
      fileUrl: input.fileUrl,
      fileName: input.fileName,
      ...(input.rawText && { rawText: input.rawText }),
      ...(input.targetLanguage && { targetLanguage: input.targetLanguage }),
    },
    select: documentSummarySelect,
  });
}

export async function updateDocumentStatus(
  userId: string,
  documentId: string,
  status: DocumentStatus,
): Promise<DocumentSummary> {
  const id = parseRecordId(documentId, RESOURCE);
  return withNotFound(() =>
    getPrisma().document.update({
      where: { id_userId: { id, userId } },
      data: { status },
      select: documentSummarySelect,
    }),
  );
}

/** Fields needed to read or answer questions about a document, including its text. */
export async function getDocumentSource(userId: string, documentId: string) {
  const id = parseRecordId(documentId, RESOURCE);
  const document = await getPrisma().document.findUnique({
    where: { id_userId: { id, userId } },
    select: { fileUrl: true, rawText: true, plainSummary: true, targetLanguage: true },
  });
  if (!document) throw new NotFoundError(RESOURCE);
  return document;
}

/** Documents this user created since `since`, for upload rate limiting. */
export async function countDocumentsSince(userId: string, since: Date): Promise<number> {
  return getPrisma().document.count({ where: { userId, createdAt: { gte: since } } });
}

/** A PROCESSING claim older than this is treated as abandoned (e.g. a crash). */
const STALE_PROCESSING_MS = 5 * 60 * 1000;

/**
 * True when a document can be (re)analyzed now: it failed, was never read, or
 * its PROCESSING claim was abandoned, for example when the function was
 * stopped at its time limit.
 */
export function canRetryDocument(document: Pick<DocumentSummary, "status" | "updatedAt">, now = Date.now()): boolean {
  if (document.status === "FAILED" || document.status === "PENDING") return true;
  return document.status === "PROCESSING" && now - document.updatedAt.getTime() > STALE_PROCESSING_MS;
}

/**
 * Atomically moves a document to PROCESSING and stores its text. Fails with
 * ConflictError while another analysis of the same document is running, so a
 * double-submit cannot start two paid model calls.
 */
export async function claimDocumentForProcessing(
  userId: string,
  documentId: string,
  rawText?: string,
): Promise<{ targetLanguage: string }> {
  const id = parseRecordId(documentId, RESOURCE);
  const prisma = getPrisma();
  const staleBefore = new Date(Date.now() - STALE_PROCESSING_MS);

  const { count } = await prisma.document.updateMany({
    where: {
      id,
      userId,
      OR: [{ status: { not: "PROCESSING" } }, { updatedAt: { lt: staleBefore } }],
    },
    data: { status: "PROCESSING", ...(rawText !== undefined && { rawText }) },
  });

  const document = await prisma.document.findUnique({
    where: { id_userId: { id, userId } },
    select: { targetLanguage: true },
  });
  if (!document) throw new NotFoundError(RESOURCE);
  if (count === 0) throw new ConflictError("This document is already being analyzed.");
  return document;
}

/**
 * Stores the AI analysis and replaces the document's action items in one
 * transaction, then marks the document COMPLETED.
 */
export async function saveDocumentAnalysis(
  userId: string,
  documentId: string,
  analysis: DocumentAnalysisInput,
): Promise<DocumentDetail> {
  const id = parseRecordId(documentId, RESOURCE);

  return withNotFound(() =>
    getPrisma().$transaction(async (tx) => {
      // Ownership check first; throws P2025 when this user has no such document.
      await tx.document.update({
        where: { id_userId: { id, userId } },
        data: {
          rawText: analysis.rawText,
          plainSummary: analysis.plainSummary,
          detectedLanguage: analysis.detectedLanguage,
          documentType: analysis.documentType,
          keyFacts: analysis.keyFacts,
          callScript: analysis.callScript,
          noticeFacts: analysis.notice ?? Prisma.DbNull,
          status: "COMPLETED",
        },
        select: { id: true },
      });

      await tx.actionItem.deleteMany({ where: { documentId: id, userId } });
      if (analysis.actionItems.length > 0) {
        await tx.actionItem.createMany({
          data: analysis.actionItems.map((item, position) => ({
            documentId: id,
            userId,
            position,
            title: item.title,
            description: item.description,
            dueDate: item.dueDate,
            consequence: item.consequence,
            priority: item.priority,
            sourceQuote: item.sourceQuote,
            deadlineText: item.deadlineText,
            deadlineVerified: item.deadlineVerified,
            relativeDays: item.relativeDays,
            businessDays: item.businessDays,
          })),
        });
      }

      return tx.document.findUniqueOrThrow({
        where: { id_userId: { id, userId } },
        select: documentDetailSelect,
      });
    }),
  );
}

/** Deletes the document and, by cascade, its action items. */
export async function deleteDocument(userId: string, documentId: string): Promise<void> {
  const id = parseRecordId(documentId, RESOURCE);
  await withNotFound(() =>
    getPrisma().document.delete({ where: { id_userId: { id, userId } }, select: { id: true } }),
  );
}

/** Maps Prisma's "record to update/delete not found" error to NotFoundError. */
async function withNotFound<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundError(RESOURCE);
    }
    throw error;
  }
}
