import { describe, expect, it } from "vitest";
import { pickVoice } from "@/lib/speech/pick-voice";

const voices = [
  { lang: "en-US" },
  { lang: "es_MX" },
  { lang: "zh-CN" },
  { lang: "zh-TW" },
  { lang: "nb-NO" },
  { lang: "fil-PH" },
  { lang: "pa-IN" },
  { lang: "haw-US" },
  { lang: "iw-IL" },
];

describe("pickVoice", () => {
  it.each([
    ["en", "en-US"],
    ["es", "es_MX"],
    ["zh", "zh-CN"],
    ["zh-Hant", "zh-TW"],
    ["no", "nb-NO"],
    ["tl", "fil-PH"],
    ["pa", "pa-IN"],
    ["he", "iw-IL"],
    ["haw", "haw-US"],
  ])("finds a voice for %s", (tag, expected) => {
    expect(pickVoice(voices, tag)?.lang).toBe(expected);
  });

  it("matches whole subtags only", () => {
    expect(pickVoice([{ lang: "haw-US" }], "ha")).toBeNull();
  });

  it("never reads Shahmukhi Punjabi with a Gurmukhi voice", () => {
    expect(pickVoice(voices, "pa-Arab")).toBeNull();
    expect(pickVoice([...voices, { lang: "pa-PK" }], "pa-Arab")?.lang).toBe("pa-PK");
  });

  it("returns null when the device has no voice for the language", () => {
    expect(pickVoice(voices, "am")).toBeNull();
  });
});
