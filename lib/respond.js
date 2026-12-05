// respond.js — 响应辅助
export function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

export function ok(res, data) { return json(res, { ok: true, ...data }); }
export function fail(res, message, status = 400) { return json(res, { ok: false, error: message }, status); }
export function unauthorized(res) { return fail(res, '未授权', 401); }
export function forbidden(res) { return fail(res, '禁止访问', 403); }

export async function parseBody(req) {
  if (req.body) {
    if (Buffer.isBuffer(req.body)) {
      try { return JSON.parse(req.body.toString('utf-8')); } catch { return null; }
    }
    return req.body;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return null;
  const raw = Buffer.concat(chunks).toString('utf-8');
  try { return JSON.parse(raw); } catch { return null; }
}
