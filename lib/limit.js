// Sliding-window limit per client key (IP). In memory, per process.
export function createRateLimiter({max, windowMs}) {
  const hits = new Map();
  return {
    allow(key, now) {
      for (const [k, times] of hits) {
        while (times.length && times[0] <= now - windowMs) times.shift();
        if (!times.length) hits.delete(k);
      }
      const times = hits.get(key) || [];
      if (times.length >= max) return false;
      times.push(now);
      hits.set(key, times);
      return true;
    },
    size: () => hits.size,
  };
}
