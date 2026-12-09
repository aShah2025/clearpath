import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

const aiEnvSchema = z.object({
  GEMINI_API_KEY: z
    .string()
    .trim()
    .min(1)
    .refine((value) => !value.includes("<"), "still the placeholder from .env.example"),
  // gemini-3.5-flash returns the same verified results as 3.8-flash in about
  // a fifth of the time (≈10s vs ≈50s for a one-page notice) and is less often
  // overloaded. The fallback takes over when the main model is busy or slow.
  GEMINI_MODEL: optionalModel("gemini-3.5-flash"),
  GEMINI_FALLBACK_MODEL: optionalModel("gemini-3.8-flash"),
});

/** A model id from the environment, or `fallback` when unset or blank. */
function optionalModel(fallback: string) {
  return z.preprocess(
    (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined),
    z.string().default(fallback),
  );
}

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type AiEnv = z.infer<typeof aiEnvSchema>;

let cached: ServerEnv | undefined;
let cachedAi: AiEnv | undefined;

/**
 * Validated server environment. Parsed lazily so `next build` can run without
 * secrets; the first request that needs them fails with a clear message.
 */
export function getServerEnv(): ServerEnv {
  if (cached) return cached;

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${missing}`);
  }

  cached = result.data;
  return cached;
}

/**
 * Gemini settings only. Kept apart from getServerEnv() so the no-account
 * flow runs with just GEMINI_API_KEY, without any Supabase configuration.
 */
export function getAiEnv(): AiEnv {
  if (cachedAi) return cachedAi;

  const result = aiEnvSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${missing}`);
  }

  cachedAi = result.data;
  return cachedAi;
}

/** Set and not a `<placeholder>` left over from .env.example. */
function isConfigured(value: string | undefined): boolean {
  return Boolean(value && !value.includes("<"));
}

/** True when Supabase and the database are configured, so accounts can be used. */
export function accountsEnabled(): boolean {
  return [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.DATABASE_URL,
  ].every(isConfigured);
}
