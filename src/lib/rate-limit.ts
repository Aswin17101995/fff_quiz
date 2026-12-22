declare global {
  var _fffRateLimitMap: Map<string, number[]> | undefined;
}

function getBucketMap(): Map<string, number[]> {
  if (!global._fffRateLimitMap) {
    global._fffRateLimitMap = new Map();
  }
  return global._fffRateLimitMap;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const map = getBucketMap();
  const prev = map.get(key) ?? [];
  const fresh = prev.filter((ts) => now - ts < windowMs);

  if (fresh.length >= maxRequests) {
    const oldest = fresh[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    map.set(key, fresh);
    return { allowed: false, retryAfterSec };
  }

  fresh.push(now);
  map.set(key, fresh);

  // Light periodic cleanup
  if (map.size > 5000) {
    for (const [k, timestamps] of map.entries()) {
      const kept = timestamps.filter((ts) => now - ts < 60000);
      if (kept.length === 0) map.delete(k);
      else map.set(k, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip') || 'local';
}
