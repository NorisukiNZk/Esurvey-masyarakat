const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

interface AttemptRecord {
  timestamps: number[];
}

const globalStore = globalThis as unknown as {
  __loginRateLimitStore?: Map<string, AttemptRecord>;
};

function getStore(): Map<string, AttemptRecord> {
  if (!globalStore.__loginRateLimitStore) {
    globalStore.__loginRateLimitStore = new Map<string, AttemptRecord>();
  }
  return globalStore.__loginRateLimitStore;
}

function pruneTimestamps(timestamps: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return timestamps.filter((t) => t > cutoff);
}

export function checkLoginRateLimit(key: string, now = Date.now()): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterMinutes: number;
} {
  const store = getStore();
  const rec = store.get(key);
  if (!rec) {
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS, retryAfterMinutes: 0 };
  }

  const valid = pruneTimestamps(rec.timestamps, now);
  if (valid.length === 0) {
    store.delete(key);
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS, retryAfterMinutes: 0 };
  }

  rec.timestamps = valid;
  if (valid.length >= MAX_FAILED_ATTEMPTS) {
    const oldest = valid[0];
    const retryMs = Math.max(60_000, oldest + WINDOW_MS - now);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterMinutes: Math.ceil(retryMs / 60_000),
    };
  }

  return {
    allowed: true,
    remainingAttempts: MAX_FAILED_ATTEMPTS - valid.length,
    retryAfterMinutes: 0,
  };
}

export function recordFailedLoginAttempt(key: string, now = Date.now()): void {
  const store = getStore();
  const rec = store.get(key);
  const valid = rec ? pruneTimestamps(rec.timestamps, now) : [];
  valid.push(now);
  store.set(key, { timestamps: valid });
}

export function clearLoginAttempts(key: string): void {
  getStore().delete(key);
}

export function resetAllLoginAttemptsForTest(): void {
  getStore().clear();
}
