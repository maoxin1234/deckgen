import { NextResponse } from "next/server";

// Lightweight in-memory rate limiter for the generation endpoints. Protects a
// self-hosted instance from runaway token spend / abuse. Per-process only (fine
// for single-instance self-hosting); for multi-instance use a shared store.
//
// Config:
//   RATE_LIMIT_PER_MIN   max requests per IP per window (default 20; 0 disables)
//   RATE_LIMIT_WINDOW_MS window length in ms (default 60000)

interface Bucket {
  count: number;
  resetAt: number;
}
const buckets = new Map<string, Bucket>();

function clientKey(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

// Returns a 429 NextResponse when over the limit, otherwise null (proceed).
export function checkRateLimit(req: Request): NextResponse | null {
  const limit = Number(process.env.RATE_LIMIT_PER_MIN ?? "20");
  if (!Number.isFinite(limit) || limit <= 0) return null; // disabled
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? "60000");
  const key = clientKey(req);
  const now = Date.now();

  let b = buckets.get(key);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;

  // Opportunistic cleanup so the map doesn't grow unbounded.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
  }

  if (b.count > limit) {
    const retryAfter = Math.ceil((b.resetAt - now) / 1000);
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${retryAfter}s.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  return null;
}
