import { describe, expect, it } from "vitest";
import { estimateDueDate } from "@/lib/calendar/estimate";

describe("estimateDueDate", () => {
  it("counts calendar days after the day received", () => {
    expect(estimateDueDate("2026-11-18", 5, false)).toBe("2026-11-23T00:00:00.000Z");
  });

  it("skips weekends for business days", () => {
    // Wednesday 2026-11-18 + 5 business days = Wednesday 2026-11-25.
    expect(estimateDueDate("2026-11-18", 5, true)).toBe("2026-11-25T00:00:00.000Z");
    // Friday + 1 business day = Monday.
    expect(estimateDueDate("2026-11-20", 1, true)).toBe("2026-11-23T00:00:00.000Z");
  });

  it("crosses month and year boundaries", () => {
    expect(estimateDueDate("2026-12-29", 5, false)).toBe("2027-01-03T00:00:00.000Z");
  });

  it("rejects bad input", () => {
    expect(estimateDueDate("2026-02-30", 5, false)).toBeNull();
    expect(estimateDueDate("not a date", 5, false)).toBeNull();
    expect(estimateDueDate("2026-11-18", 0, false)).toBeNull();
    expect(estimateDueDate("2026-11-18", 2.5, false)).toBeNull();
  });
});
