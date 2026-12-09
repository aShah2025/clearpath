import { describe, expect, it } from "vitest";
import { daysUntil, formatDaysUntil, localToday, urgencyOf } from "@/lib/calendar/days-until";

describe("daysUntil", () => {
  it("counts calendar days from the reader's local date", () => {
    expect(daysUntil("2026-12-08T00:00:00.000Z", "2026-12-08")).toBe(0);
    expect(daysUntil("2026-12-09T00:00:00.000Z", "2026-12-08")).toBe(1);
    expect(daysUntil("2026-12-02T00:00:00.000Z", "2026-12-08")).toBe(-6);
    expect(daysUntil("2027-01-01T00:00:00.000Z", "2026-12-31")).toBe(1);
  });

  it("is not thrown off by daylight saving changes", () => {
    expect(daysUntil("2026-11-02T00:00:00.000Z", "2026-10-31")).toBe(2);
    expect(daysUntil("2026-03-09T00:00:00.000Z", "2026-03-07")).toBe(2);
  });
});

describe("urgencyOf", () => {
  it("marks passed, soon, and later dates", () => {
    expect(urgencyOf(-1)).toBe("passed");
    expect(urgencyOf(0)).toBe("soon");
    expect(urgencyOf(3)).toBe("soon");
    expect(urgencyOf(4)).toBe("later");
  });
});

describe("formatDaysUntil", () => {
  it("speaks the reader's language", () => {
    expect(formatDaysUntil(0, "en")).toBe("today");
    expect(formatDaysUntil(1, "en")).toBe("tomorrow");
    expect(formatDaysUntil(-6, "en")).toBe("6 days ago");
    expect(formatDaysUntil(1, "es")).toBe("mañana");
  });

  it("falls back to English for an unusable tag", () => {
    expect(formatDaysUntil(2, "not a tag!")).toBe("in 2 days");
  });
});

describe("localToday", () => {
  it("formats the local date", () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
