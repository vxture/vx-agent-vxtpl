// Process-local fixed-window rate limit per workspace and subject.

export const CHAT_TURNS_PER_MINUTE = 6;
const WINDOW_MS = 60_000;

interface Bucket {
  windowStart: number;
  count: number;
}

interface RateGlobal {
  __vxtplChatRate?: { buckets: Map<string, Bucket>; sweptAt: number };
}

function rateState() {
  const g = globalThis as RateGlobal;
  g.__vxtplChatRate ??= { buckets: new Map(), sweptAt: Number.NEGATIVE_INFINITY };
  return g.__vxtplChatRate;
}

export interface RateVerdict {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export function allowChatTurn(key: string, now: number = Date.now()): RateVerdict {
  const state = rateState();
  const map = state.buckets;
  if (now - state.sweptAt >= WINDOW_MS) {
    for (const [key, bucket] of map) {
      if (now - bucket.windowStart >= WINDOW_MS) map.delete(key);
    }
    state.sweptAt = now;
  }
  const b = map.get(key);
  if (!b || now - b.windowStart >= WINDOW_MS) {
    map.set(key, { windowStart: now, count: 1 });
    return { allowed: true };
  }
  if (b.count < CHAT_TURNS_PER_MINUTE) {
    b.count++;
    return { allowed: true };
  }
  return { allowed: false, retryAfterSeconds: Math.ceil((b.windowStart + WINDOW_MS - now) / 1000) };
}

/** Tests only: drop all buckets. */
export function resetChatRate(): void {
  const state = rateState();
  state.buckets.clear();
  state.sweptAt = Number.NEGATIVE_INFINITY;
}
