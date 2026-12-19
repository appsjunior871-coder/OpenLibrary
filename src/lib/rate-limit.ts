/**
 * In-memory sliding-window rate limiter.
 * Suitable for a single server instance (MVP). For multi-instance deployments,
 * Optionally backed by Upstash Redis REST for serverless deployments.
 */
import { getEnv } from './env';

type Bucket = number[]; // timestamps (ms)

const store = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number, windowMs: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of store) {
    const kept = bucket.filter(t => now - t < windowMs);
    if (kept.length === 0) store.delete(key);
    else store.set(key, kept);
  }
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now, windowMs);
  const bucket = (store.get(key) ?? []).filter(t => now - t < windowMs);
  if (bucket.length >= limit) {
    const oldest = bucket[0];
    store.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }
  bucket.push(now);
  store.set(key, bucket);
  return { allowed: true, remaining: limit - bucket.length, retryAfterSeconds: 0 };
}

export async function checkDistributedRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const env = getEnv();
  if (!env.RATE_LIMIT_REDIS_URL || !env.RATE_LIMIT_REDIS_TOKEN) {
    return checkRateLimit(key, limit, windowMs);
  }
  try {
    const redisKey = `openlibrary:rate-limit:${key}`;
    const pipelineResponse = await fetch(
      `${env.RATE_LIMIT_REDIS_URL.replace(/\/$/, '')}/pipeline`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RATE_LIMIT_REDIS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', redisKey],
          ['PTTL', redisKey],
        ]),
      }
    );
    if (!pipelineResponse.ok) throw new Error(`Redis responded ${pipelineResponse.status}`);
    const pipeline = (await pipelineResponse.json()) as { result?: number }[];
    const count = Number(pipeline[0]?.result ?? 0);
    const ttlMs = Number(pipeline[1]?.result ?? -1);
    if (count === 1 || ttlMs < 0) {
      await fetch(
        `${env.RATE_LIMIT_REDIS_URL.replace(/\/$/, '')}/pexpire/${encodeURIComponent(redisKey)}/${windowMs}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.RATE_LIMIT_REDIS_TOKEN}` },
        }
      );
    }
    if (count > limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : windowMs) / 1000)),
      };
    }
    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: 0,
    };
  } catch {
    // Redis outage must not disable authentication or generate a 500:
    // retain the instance-local limiter as an availability fallback.
    return checkRateLimit(key, limit, windowMs);
  }
}

/** Test helper. */
export function resetRateLimits() {
  store.clear();
}
