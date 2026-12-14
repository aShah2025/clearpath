import type { NoticeFacts } from "@/lib/legal/notice-rules";

export type TimelineEntry = {
  id: string;
  title: string;
  description: string;
  /** ISO timestamp at midnight UTC; always display in UTC. */
  dueDate: string | null;
  consequence: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  isCompleted: boolean;
  /** Text from the document this step is based on, already found in the document. */
  sourceQuote: string | null;
  /** The deadline in the document's own words, one per line. */
  deadlineText: string | null;
  /** False when the deadline wording could not be found in the document. */
  deadlineVerified: boolean;
  /** Days allowed after receiving the document, when the deadline is relative. */
  relativeDays: number | null;
  businessDays: boolean;
};

/** The at-a-glance part of an explanation. */
export type DocumentOverview = {
  /** Short name of the document, in the explanation's language. */
  documentType: string | null;
  /** Facts whose value was found word for word in the document. */
  keyFacts: { label: string; value: string }[];
  /** What to say when calling legal aid, in the explanation's language. */
  callScript: string | null;
  /** Facts read off a landlord notice, for the state-law check. */
  notice: NoticeFacts | null;
};

/** An explanation made without an account, kept only in this browser. */
export type GuestExplanation = Partial<DocumentOverview> & {
  summary: string;
  detectedLanguage: string;
  targetLanguage: string;
  items: TimelineEntry[];
  /** The document's text, needed to answer follow-up questions. */
  text: string;
  fileName: string;
  createdAt: string;
  /** YYYY-MM-DD the person says they received the notice. */
  receivedDate?: string;
};
