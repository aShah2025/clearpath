import { RateLimitedError } from "@/lib/errors";

const hits = new Map<string, number[]>();
const MAX_KEYS = 10_000;

/**
 * Best-effort, per-instance limiter for paid model calls. It resets on deploy
 * and is not shared between serverless instances.
 */
export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
  message?: string,
): void {
  if (hits.size > MAX_KEYS) prune(windowMs, now);

  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    throw new RateLimitedError(message);
  }
  recent.push(now);
  hits.set(key, recent);
}

/** Drops keys with no hits inside the window, so the map cannot grow forever. */
function prune(windowMs: number, now: number): void {
  for (const [key, times] of hits) {
    if (times.every((time) => now - time >= windowMs)) hits.delete(key);
  }
}

/**
 * The caller's address for rate limiting people without an account. It comes
 * from proxy headers, so it is only as trustworthy as the host in front of
 * the app (Vercel and similar hosts set it themselves).
 */
export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}
