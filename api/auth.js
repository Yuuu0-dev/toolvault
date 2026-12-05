// api/auth.js — 登录 / 登出 / 检查
import { parseBody, ok, fail, unauthorized } from '../lib/respond.js';
import { safeCompare, extractToken, setSecurityHeaders } from '../lib/security.js';
import { checkRate, getClientIP } from '../lib/rateLimit.js';
import { createSession, validateSession, destroySession } from '../lib/session.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  const ip = getClientIP(req);

  if (req.method === 'POST') {
    // 防暴力破解：每 IP 15 分钟内最多 5 次登录尝试
    const r = checkRate('login', ip, { max: 5, windowMs: 15 * 60_000 });
    if (!r.allowed) {
      res.setHeader('Retry-After', String(r.retryAfter));
      return fail(res, '登录尝试过于频繁，请稍后再试', 429);
    }

    const body = await parseBody(req);
    const action = body?.action || '';

    if (action === 'login') {
      const password = body?.password || '';
      if (safeCompare(password, process.env.LOGIN_PASSWORD || 'tv-login-2024')) {
        const token = createSession();
        res.setHeader('Set-Cookie', `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${7 * 24 * 3600}`);
        return ok(res, { token });
      }
      return fail(res, '密码错误', 401);
    }

    if (action === 'logout') {
      const token = extractToken(req);
      if (token) destroySession(token);
      res.setHeader('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0');
      return ok(res, {});
    }
  }

  if (req.method === 'GET') {
    const token = extractToken(req);
    if (validateSession(token)) return ok(res, { authenticated: true });
    return unauthorized(res);
  }

  return fail(res, 'Method Not Allowed', 405);
}
