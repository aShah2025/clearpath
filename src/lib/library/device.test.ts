import { describe, expect, it } from "vitest";
import { MAX_SAVED, parseLibrary } from "@/lib/library/device";

const entry = (createdAt: string, extra: Record<string, unknown> = {}) => ({
  summary: "s",
  items: [],
  text: "t",
  fileName: "notice.pdf",
  createdAt,
  targetLanguage: "en",
  detectedLanguage: "en",
  ...extra,
});

describe("parseLibrary", () => {
  it("sorts newest first, drops bad and duplicate entries", () => {
    const raw = JSON.stringify([entry("2026-01-01"), entry("2026-03-01"), { nope: true }, entry("2026-03-01"), entry("2026-02-01", { targetLanguage: "xx" })]);
    expect(parseLibrary(raw).map((saved) => saved.createdAt)).toEqual(["2026-03-01", "2026-01-01"]);
  });

  it("keeps the single explanation saved before the library existed", () => {
    expect(parseLibrary(null, JSON.stringify(entry("2025-12-01"))).map((saved) => saved.createdAt)).toEqual(["2025-12-01"]);
  });

  it("survives corrupt storage and caps the list", () => {
    expect(parseLibrary("{not json", "also bad")).toEqual([]);
    const many = Array.from({ length: MAX_SAVED + 5 }, (_, index) => entry(`2026-01-${String(index + 1).padStart(2, "0")}`));
    expect(parseLibrary(JSON.stringify(many))).toHaveLength(MAX_SAVED);
  });
});
