const TRACK_WINDOW_MS = 10 * 60 * 1000;
const TRACK_MAX_REQUESTS = 20;

const globalTrackStore = globalThis as unknown as {
  __publicTrackRateStore?: Map<string, number[]>;
};

function getTrackStore(): Map<string, number[]> {
  if (!globalTrackStore.__publicTrackRateStore) {
    globalTrackStore.__publicTrackRateStore = new Map<string, number[]>();
  }
  return globalTrackStore.__publicTrackRateStore;
}

export function checkPublicTrackRateLimit(ipHash: string, now = Date.now()): boolean {
  const store = getTrackStore();
  const cutoff = now - TRACK_WINDOW_MS;
  const recent = (store.get(ipHash) ?? []).filter((t) => t > cutoff);
  if (recent.length >= TRACK_MAX_REQUESTS) {
    store.set(ipHash, recent);
    return false;
  }
  recent.push(now);
  store.set(ipHash, recent);
  return true;
}

export function resetPublicTrackRateLimitForTest(): void {
  getTrackStore().clear();
}
