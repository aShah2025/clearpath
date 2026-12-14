/*
 * Minimum notice a landlord must give before ending a tenancy for unpaid
 * rent, by US state. The checker is plain code over this table: the AI only
 * reads facts off the notice, it never decides whether a notice is legal.
 *
 * Each rule cites the statute it comes from. Laws change, so the UI always
 * shows the source and the date these rules were last checked, and tells the
 * reader to confirm with legal aid before acting.
 */

export const RULES_CHECKED = "2026-12-13";

export type NoticeRule = {
  state: string;
  name: string;
  /** Fewest days an unpaid-rent notice may give. */
  minDays: number;
  /** True when weekends and court or legal holidays are not counted. */
  excludesWeekends: boolean;
  /** True when the notice must state the amount of rent owed. */
  amountRequired: boolean;
  citation: string;
  url: string;
};

export const NOTICE_RULES: Record<string, NoticeRule> = {
  AZ: {
    state: "AZ",
    name: "Arizona",
    minDays: 5,
    excludesWeekends: false,
    amountRequired: false,
    citation: "Ariz. Rev. Stat. § 33-1368(B)",
    url: "https://www.azleg.gov/ars/33/01368.htm",
  },
  CA: {
    state: "CA",
    name: "California",
    minDays: 3,
    excludesWeekends: true,
    amountRequired: true,
    citation: "Cal. Code Civ. Proc. § 1161(2)",
    url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CCP&sectionNum=1161",
  },
  FL: {
    state: "FL",
    name: "Florida",
    minDays: 3,
    excludesWeekends: true,
    amountRequired: false,
    citation: "Fla. Stat. § 83.56(3)",
    url: "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0000-0099/0083/Sections/0083.56.html",
  },
  IL: {
    state: "IL",
    name: "Illinois",
    minDays: 5,
    excludesWeekends: false,
    amountRequired: false,
    citation: "735 ILCS 5/9-209",
    url: "https://ilga.gov/Documents/legislation/ilcs/documents/073500050K9-209.htm",
  },
  MA: {
    state: "MA",
    name: "Massachusetts",
    minDays: 14,
    excludesWeekends: false,
    amountRequired: false,
    citation: "Mass. Gen. Laws ch. 186, §§ 11–12",
    url: "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter186/Section11",
  },
  NY: {
    state: "NY",
    name: "New York",
    minDays: 14,
    excludesWeekends: false,
    amountRequired: false,
    citation: "N.Y. Real Prop. Actions & Proc. Law § 711(2)",
    url: "https://www.nysenate.gov/legislation/laws/RPA/711",
  },
  OH: {
    state: "OH",
    name: "Ohio",
    minDays: 3,
    excludesWeekends: false,
    amountRequired: false,
    citation: "Ohio Rev. Code § 1923.04",
    url: "https://codes.ohio.gov/ohio-revised-code/section-1923.04",
  },
  WA: {
    state: "WA",
    name: "Washington",
    minDays: 14,
    excludesWeekends: false,
    amountRequired: false,
    citation: "Rev. Code Wash. § 59.12.030(3)",
    url: "https://app.leg.wa.gov/RCW/default.aspx?cite=59.12.030",
  },
};

export const SUPPORTED_STATES = Object.values(NOTICE_RULES).sort((a, b) => a.name.localeCompare(b.name));

export const NOTICE_KINDS = ["PAY_RENT_OR_LEAVE", "FIX_PROBLEM_OR_LEAVE", "LEAVE_NO_REASON", "COURT_PAPERS", "OTHER"] as const;
export const DAY_COUNTS = ["CALENDAR", "BUSINESS_OR_COURT", "NOT_SAID"] as const;

/** Facts read off a notice. Stored with the explanation. */
export type NoticeFacts = {
  kind: (typeof NOTICE_KINDS)[number];
  /** Two-letter US state code from the property address, or "" when not stated. */
  state: string;
  daysGiven: number | null;
  dayCount: (typeof DAY_COUNTS)[number];
  amountStated: boolean;
};

export type NoticeFinding =
  | { code: "TOO_SHORT"; given: number; min: number }
  | { code: "MEETS_MINIMUM"; given: number; min: number }
  | { code: "DAYS_UNCLEAR"; min: number }
  | { code: "WEEKENDS_DONT_COUNT" }
  | { code: "AMOUNT_MISSING" };

export type NoticeCheck =
  | { status: "NOT_A_RENT_NOTICE" }
  | { status: "NEEDS_STATE" }
  | { status: "STATE_NOT_COVERED"; state: string }
  | { status: "CHECKED"; rule: NoticeRule; findings: NoticeFinding[]; problem: boolean };

/** Compares an unpaid-rent notice with its state's minimum notice rules. */
export function checkNotice(facts: NoticeFacts, chosenState?: string): NoticeCheck {
  if (facts.kind !== "PAY_RENT_OR_LEAVE") return { status: "NOT_A_RENT_NOTICE" };

  const state = (chosenState || facts.state).trim().toUpperCase();
  if (!state) return { status: "NEEDS_STATE" };
  const rule = NOTICE_RULES[state];
  if (!rule) return { status: "STATE_NOT_COVERED", state };

  const findings: NoticeFinding[] = [];
  if (facts.daysGiven === null) {
    findings.push({ code: "DAYS_UNCLEAR", min: rule.minDays });
  } else if (facts.daysGiven < rule.minDays) {
    findings.push({ code: "TOO_SHORT", given: facts.daysGiven, min: rule.minDays });
  } else {
    findings.push({ code: "MEETS_MINIMUM", given: facts.daysGiven, min: rule.minDays });
  }
  if (rule.excludesWeekends && facts.dayCount !== "BUSINESS_OR_COURT") {
    findings.push({ code: "WEEKENDS_DONT_COUNT" });
  }
  if (rule.amountRequired && !facts.amountStated) {
    findings.push({ code: "AMOUNT_MISSING" });
  }

  const problem = findings.some((finding) => finding.code === "TOO_SHORT" || finding.code === "AMOUNT_MISSING");
  return { status: "CHECKED", rule, findings, problem };
}

/** Reads stored notice facts back, rejecting anything malformed. */
export function parseNoticeFacts(value: unknown): NoticeFacts | null {
  if (typeof value !== "object" || value === null) return null;
  const facts = value as Record<string, unknown>;
  if (!NOTICE_KINDS.includes(facts.kind as NoticeFacts["kind"])) return null;
  if (!DAY_COUNTS.includes(facts.dayCount as NoticeFacts["dayCount"])) return null;
  const daysGiven = facts.daysGiven;
  return {
    kind: facts.kind as NoticeFacts["kind"],
    state: typeof facts.state === "string" && /^[A-Z]{2}$/.test(facts.state) ? facts.state : "",
    daysGiven: typeof daysGiven === "number" && Number.isInteger(daysGiven) && daysGiven > 0 && daysGiven <= 365 ? daysGiven : null,
    dayCount: facts.dayCount as NoticeFacts["dayCount"],
    amountStated: facts.amountStated === true,
  };
}
