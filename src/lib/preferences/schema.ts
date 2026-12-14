import { z } from "zod";

/*
 * Personal settings. Kept on the device by default; a signed-in person's
 * settings are also stored with their account so they follow them.
 * The letter details are only ever filled into letters in the browser; they
 * are never sent to the AI.
 */

const field = (max: number) => z.string().trim().max(max).catch("").default("");

export const preferencesSchema = z.object({
  /** Two-letter US state code, or "" when not chosen. */
  state: z
    .string()
    .trim()
    .transform((value) => (/^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : ""))
    .catch("")
    .default(""),
  name: field(120),
  address: field(300),
  phone: field(40),
  email: field(200),
  largeText: z.boolean().catch(false).default(false),
  autoSave: z.boolean().catch(false).default(false),
});

export type Preferences = z.output<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = preferencesSchema.parse({});

/** Reads stored settings, repairing anything malformed instead of failing. */
export function parsePreferences(value: unknown): Preferences {
  const result = preferencesSchema.safeParse(value ?? {});
  return result.success ? result.data : DEFAULT_PREFERENCES;
}

/** Fills letter placeholders such as [Your name] with the person's saved details. */
export function fillLetterDetails(letter: string, preferences: Pick<Preferences, "name" | "address" | "phone" | "email">): string {
  return letter.replaceAll(/\[([^\]\n]{2,60})\]/g, (match, inner: string) => {
    const label = inner.toLowerCase();
    if (!/\byour\b|\btu\b|\bsu\b|\bseu\b/.test(label) && !/name|nombre|nome/.test(label)) return match;
    if (/e-?mail|correo/.test(label)) return preferences.email || match;
    if (/phone|tel[eé]fono|telefone/.test(label)) return preferences.phone || match;
    if (/address|direcci[oó]n|endere[cç]o/.test(label)) return preferences.address || match;
    if (/name|nombre|nome/.test(label) && !/landlord|company|sender/.test(label)) return preferences.name || match;
    return match;
  });
}
