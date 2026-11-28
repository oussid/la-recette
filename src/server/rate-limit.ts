import "server-only";

/**
 * Fixed-window in-memory limiter. Fine for a single container;
 * swap the store for Redis if the app is scaled horizontally.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 10_000) sweep(now);
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

function sweep(now: number) {
  for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
}
