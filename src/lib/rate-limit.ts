declare global {
  // eslint-disable-next-line no-var
  var __rfrRateLimit: Map<string, number[]> | undefined;
}

function getBucketMap(): Map<string, number[]> {
  if (!globalThis.__rfrRateLimit) {
    globalThis.__rfrRateLimit = new Map();
  }
  return globalThis.__rfrRateLimit;
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const map = getBucketMap();
  const timestamps = (map.get(key) ?? []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    map.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  map.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}
