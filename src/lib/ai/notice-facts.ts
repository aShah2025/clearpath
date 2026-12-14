import type { DocumentAnalysis } from "@/lib/ai/schema";
import type { NoticeFacts } from "@/lib/legal/notice-rules";

/** The notice facts in the shape the app stores, or null when the model gave none. */
export function toNoticeFacts(analysis: Pick<DocumentAnalysis, "notice">): NoticeFacts | null {
  const notice = analysis.notice;
  if (!notice) return null;
  return {
    kind: notice.kind,
    state: notice.state,
    daysGiven: notice.days_given,
    dayCount: notice.day_count,
    amountStated: notice.amount_stated,
  };
}
