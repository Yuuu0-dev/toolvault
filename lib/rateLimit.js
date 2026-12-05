// rateLimit.js — 限流（进程内 Map，单实例有效；多实例需换 Redis）
export function getClientIP(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  return req.socket?.remoteAddress || '127.0.0.1';
}

const stores = new Map(); // key -> { timestamps: number[] }

export function checkRate(key, ip, opts = {}) {
  const { max = 100, windowMs = 60_000 } = opts;
  const fullKey = `${key}:${ip}`;
  const now = Date.now();
  let store = stores.get(fullKey);
  if (!store) { store = { timestamps: [] }; stores.set(fullKey, store); }

  // 清理过期
  store.timestamps = store.timestamps.filter(t => now - t < windowMs);

  if (store.timestamps.length >= max) {
    const oldest = store.timestamps[0];
    const retryAfter = Math.ceil((oldest + windowMs - now) / 1000);
    return { allowed: false, retryAfter };
  }
  store.timestamps.push(now);
  return { allowed: true };
}
