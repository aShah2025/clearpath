import { describe, expect, it } from "vitest";
import { checkNotice, NOTICE_RULES, parseNoticeFacts, type NoticeFacts } from "@/lib/legal/notice-rules";

const rentNotice = (overrides: Partial<NoticeFacts> = {}): NoticeFacts => ({
  kind: "PAY_RENT_OR_LEAVE",
  state: "NY",
  daysGiven: 14,
  dayCount: "CALENDAR",
  amountStated: true,
  ...overrides,
});

describe("checkNotice", () => {
  it("flags a notice shorter than the state minimum", () => {
    const check = checkNotice(rentNotice({ daysGiven: 3 }));
    expect(check).toMatchObject({ status: "CHECKED", problem: true });
    if (check.status === "CHECKED") expect(check.findings[0]).toEqual({ code: "TOO_SHORT", given: 3, min: 14 });
  });

  it("accepts a notice that meets the minimum", () => {
    const check = checkNotice(rentNotice());
    expect(check).toMatchObject({ status: "CHECKED", problem: false });
    if (check.status === "CHECKED") expect(check.findings).toEqual([{ code: "MEETS_MINIMUM", given: 14, min: 14 }]);
  });

  it("tells California tenants that weekends do not count and checks the amount", () => {
    const check = checkNotice(rentNotice({ state: "CA", daysGiven: 3, amountStated: false }));
    expect(check.status === "CHECKED" && check.findings.map((finding) => finding.code)).toEqual([
      "MEETS_MINIMUM",
      "WEEKENDS_DONT_COUNT",
      "AMOUNT_MISSING",
    ]);
    expect(check).toMatchObject({ problem: true });
  });

  it("skips the weekend note when the notice already counts court days", () => {
    const check = checkNotice(rentNotice({ state: "FL", daysGiven: 3, dayCount: "BUSINESS_OR_COURT" }));
    expect(check.status === "CHECKED" && check.findings.map((finding) => finding.code)).toEqual(["MEETS_MINIMUM"]);
  });

  it("asks for the state when the notice does not name one, and uses the chosen state", () => {
    expect(checkNotice(rentNotice({ state: "" }))).toEqual({ status: "NEEDS_STATE" });
    expect(checkNotice(rentNotice({ state: "", daysGiven: 3 }), "il")).toMatchObject({ status: "CHECKED", problem: true });
  });

  it("does not judge states or notice kinds it has no rules for", () => {
    expect(checkNotice(rentNotice({ state: "TX" }))).toEqual({ status: "STATE_NOT_COVERED", state: "TX" });
    expect(checkNotice(rentNotice({ kind: "COURT_PAPERS" }))).toEqual({ status: "NOT_A_RENT_NOTICE" });
  });

  it("reports an unclear notice period instead of guessing", () => {
    const check = checkNotice(rentNotice({ daysGiven: null }));
    expect(check).toMatchObject({ status: "CHECKED", problem: false });
    if (check.status === "CHECKED") expect(check.findings[0]).toEqual({ code: "DAYS_UNCLEAR", min: 14 });
  });

  it("cites a source for every rule", () => {
    for (const rule of Object.values(NOTICE_RULES)) {
      expect(rule.url).toMatch(/^https?:\/\//);
      expect(rule.citation).not.toBe("");
      expect(rule.minDays).toBeGreaterThan(0);
    }
  });
});

describe("parseNoticeFacts", () => {
  it("round-trips valid facts and rejects bad ones", () => {
    expect(parseNoticeFacts(rentNotice())).toEqual(rentNotice());
    expect(parseNoticeFacts({ ...rentNotice(), kind: "NOPE" })).toBeNull();
    expect(parseNoticeFacts(null)).toBeNull();
    expect(parseNoticeFacts({ ...rentNotice(), state: "new york", daysGiven: -2 })).toMatchObject({ state: "", daysGiven: null });
  });
});
