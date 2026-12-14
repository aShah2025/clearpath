import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES, fillLetterDetails, parsePreferences } from "@/lib/preferences/schema";

describe("parsePreferences", () => {
  it("repairs bad values instead of failing", () => {
    expect(parsePreferences({ state: "new york", name: 5, largeText: "yes" })).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences({ state: "ca", name: "  Sam Lee ", autoSave: true })).toMatchObject({ state: "CA", name: "Sam Lee", autoSave: true });
  });
});

describe("fillLetterDetails", () => {
  const details = { name: "Sam Lee", address: "55 Elm St, Apt 2", phone: "555-0100", email: "" };

  it("fills the person's own details and leaves the rest", () => {
    const letter = "[Your name]\n[Your Address]\nCall me at [Your phone number] or [Your email address].\nPay by [Proposed payment date].";
    expect(fillLetterDetails(letter, details)).toBe(
      "Sam Lee\n55 Elm St, Apt 2\nCall me at 555-0100 or [Your email address].\nPay by [Proposed payment date].",
    );
  });

  it("does not fill someone else's name", () => {
    expect(fillLetterDetails("Dear [Landlord name],", details)).toBe("Dear [Landlord name],");
  });

  it("fills Spanish placeholders", () => {
    expect(fillLetterDetails("[Su nombre], [Su teléfono]", details)).toBe("Sam Lee, 555-0100");
  });
});
