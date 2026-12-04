import { sql } from "drizzle-orm";
import { db, isDbConfigured } from "@/db";
import { rateLimits } from "@/db/schema";

/**
 * Fixed-window rate limiter.
 *
 * Counters live in Postgres (`rate_limits`) so every serverless instance
 * shares them; an in-memory Map is used only when the database is not
 * configured or not reachable (local development).
 */

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetInSec: number;
}

interface MemoryRecord {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, MemoryRecord>();

function checkInMemory(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();

  // Drop expired entries so the map cannot grow without bound.
  if (memoryStore.size > 1000) {
    for (const [k, record] of memoryStore) {
      if (now > record.resetAt) memoryStore.delete(k);
    }
  }

  let record = memoryStore.get(key);
  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + windowMs };
    memoryStore.set(key, record);
  }
  record.count += 1;

  return toResult(record.count, record.resetAt, limit);
}

function toResult(count: number, resetAt: number, limit: number): RateLimitResult {
  return {
    success: count <= limit,
    remaining: Math.max(0, limit - count),
    resetInSec: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
  };
}

async function checkInDatabase(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const windowSeconds = Math.ceil(windowMs / 1000);

  // One atomic statement: start a new window if the old one expired,
  // otherwise increment the existing counter.
  const [row] = await db
    .insert(rateLimits)
    .values({
      key,
      count: 1,
      resetAt: sql`now() + make_interval(secs => ${windowSeconds})`,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });

  // Occasionally clear out expired windows.
  if (Math.random() < 0.02) {
    db.delete(rateLimits)
      .where(sql`${rateLimits.resetAt} < now()`)
      .catch((error) => console.error("rate limit cleanup failed", error));
  }

  return toResult(row.count, row.resetAt.getTime(), limit);
}

/**
 * Counts one request for `key` and reports whether it is within `limit`
 * requests per `windowMs`.
 */
export async function checkRateLimit(
  key: string,
  limit: number = 5,
  windowMs: number = 10 * 60 * 1000,
): Promise<RateLimitResult> {
  if (isDbConfigured) {
    try {
      return await checkInDatabase(key, limit, windowMs);
    } catch (error) {
      console.error("rate limit store unavailable, using memory", error);
    }
  }
  return checkInMemory(key, limit, windowMs);
}

/**
 * The caller's IP. Hosting platforms such as Vercel set x-real-ip /
 * x-forwarded-for themselves, so the first value is the real client.
 */
export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
