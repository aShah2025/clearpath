import { describe, expect, it } from "vitest";
import { toKeyFacts } from "@/lib/ai/key-facts";
import type { DocumentAnalysis } from "@/lib/ai/schema";

const DOCUMENT = "Rent of $1,350.00 is past due. Case No. 26-UD-0412. Example County Superior Court.";

const analysis = (key_facts: DocumentAnalysis["key_facts"]): DocumentAnalysis => ({
  document_type: "Eviction notice",
  notice: null,
  key_facts,
  call_script: "",
  summary: "You owe rent.",
  detected_language: "en",
  actionSteps: [],
  deadlines: [],
});

describe("toKeyFacts", () => {
  it("keeps facts whose value is in the document", () => {
    expect(
      toKeyFacts(
        analysis([
          { label: "Amount owed", value: "$1,350.00" },
          { label: "Case number", value: "26-UD-0412" },
        ]),
        DOCUMENT,
      ),
    ).toEqual([
      { label: "Amount owed", value: "$1,350.00" },
      { label: "Case number", value: "26-UD-0412" },
    ]);
  });

  it("drops values the model reworded or invented", () => {
    expect(
      toKeyFacts(
        analysis([
          { label: "Amount owed", value: "$1350" },
          { label: "Phone", value: "555-0100" },
        ]),
        DOCUMENT,
      ),
    ).toEqual([]);
  });
});
