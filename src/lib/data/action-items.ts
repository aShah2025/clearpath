import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { parseRecordId } from "@/lib/data/ids";

/*
 * Tenant-scoped access to action items. Same contract as documents.ts: the
 * userId comes from requireUser() and is part of every query.
 */

const RESOURCE = "Action item";

const timelineItemSelect = {
  id: true,
  documentId: true,
  title: true,
  description: true,
  dueDate: true,
  consequence: true,
  priority: true,
  position: true,
  isCompleted: true,
  deadlineVerified: true,
  document: { select: { fileName: true } },
} satisfies Prisma.ActionItemSelect;

export type TimelineItem = Prisma.ActionItemGetPayload<{ select: typeof timelineItemSelect }>;

/** Missed deadlines stay on the list this long, so the person still sees them. */
const RECENTLY_MISSED_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * The user's unfinished steps with a confirmed date, across all documents,
 * soonest first. Includes deadlines missed in the last two weeks: a missed
 * date still needs action. Dates the document didn't confirm are left out,
 * as on the document page.
 */
export async function listUpcoming(userId: string, limit = 8): Promise<TimelineItem[]> {
  return getPrisma().actionItem.findMany({
    where: {
      userId,
      isCompleted: false,
      deadlineVerified: true,
      dueDate: { gte: new Date(Date.now() - RECENTLY_MISSED_MS) },
    },
    select: timelineItemSelect,
    orderBy: [{ dueDate: "asc" }, { documentId: "asc" }, { position: "asc" }],
    take: limit,
  });
}

export async function setActionItemCompleted(
  userId: string,
  actionItemId: string,
  isCompleted: boolean,
): Promise<TimelineItem> {
  const id = parseRecordId(actionItemId, RESOURCE);
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    // updateMany lets the owner check live in the WHERE clause; a count of 0
    // means the item does not exist or belongs to someone else.
    const { count } = await tx.actionItem.updateMany({
      where: { id, userId },
      data: { isCompleted },
    });
    if (count === 0) throw new NotFoundError(RESOURCE);

    return tx.actionItem.findFirstOrThrow({ where: { id, userId }, select: timelineItemSelect });
  });
}
