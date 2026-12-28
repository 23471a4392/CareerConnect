/**
 * Client-side login attempt throttle (UX / local-demo protection).
 * Note: Production deployments MUST enforce rate limiting server-side.
 */

interface AttemptBucket {
  count: number;
  windowStart: number;
  lockedUntil?: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;
const LOCKOUT_MS = 60_000;

const buckets = new Map<string, AttemptBucket>();

export function checkLoginRateLimit(
  identifier: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const key = identifier.trim().toLowerCase();
  const bucket = buckets.get(key);
  if (!bucket) return { allowed: true, retryAfterSeconds: 0 };

  if (bucket.lockedUntil && now < bucket.lockedUntil) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000),
    };
  }

  if (now - bucket.windowStart > WINDOW_MS) {
    buckets.delete(key);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLoginAttempt(identifier: string, now = Date.now()): void {
  const key = identifier.trim().toLowerCase();
  const existing = buckets.get(key);

  if (!existing || now - existing.windowStart > WINDOW_MS) {
    buckets.set(key, { count: 1, windowStart: now });
    return;
  }

  existing.count += 1;
  if (existing.count >= MAX_ATTEMPTS) {
    existing.lockedUntil = now + LOCKOUT_MS;
  }
}

export function resetLoginRateLimit(identifier?: string): void {
  if (identifier) {
    buckets.delete(identifier.trim().toLowerCase());
  } else {
    buckets.clear();
  }
}
