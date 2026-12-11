// api/versions.js — 版本历史 + 回溯
import { parseBody, ok, fail } from '../lib/respond.js';
import { extractToken, setSecurityHeaders } from '../lib/security.js';
import { validateSession } from '../lib/session.js';
import { loadDB, saveDB, loadVersions, restoreSnapshot, createSnapshot } from '../lib/storage.js';

function requireAuth(req) {
  const token = extractToken(req);
  return validateSession(token);
}

export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (!requireAuth(req)) return fail(res, '未授权', 401);

  if (req.method === 'GET') {
    const versions = loadVersions();
    // 只返回元数据，不返回完整快照
    return ok(res, {
      versions: versions.map(v => ({
        id: v.id,
        timestamp: v.timestamp,
        description: v.description,
        toolsCount: v.toolsCount
      }))
    });
  }

  if (req.method === 'POST') {
    const body = await parseBody(req);
    if (!body) return fail(res, '无效请求体');
    const action = body.action || '';

    if (action === 'restore') {
      const snap = restoreSnapshot(body.id);
      if (!snap) return fail(res, '快照不存在', 404);
      const db = loadDB();
      db.tools = snap.tools;
      db.categories = snap.categories;
      saveDB(db);
      // 恢复后自动创建一个"恢复点"快照
      createSnapshot(db, `从快照 ${body.id} 恢复`);
      return ok(res, { restored: true, snapshotId: body.id });
    }

    if (action === 'create') {
      const db = loadDB();
      const snap = createSnapshot(db, body.description || '手动快照');
      return ok(res, { snapshot: { id: snap.id, timestamp: snap.timestamp, description: snap.description, toolsCount: snap.toolsCount } });
    }
  }

  return fail(res, 'Method Not Allowed', 405);
}
