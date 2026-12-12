// ============================================================================
// ToolVault server.js — 零依赖单文件版
// Node.js 原生模块 only: http, fs, path, crypto, url, zlib
// 数据持久化: data/*.json
// ============================================================================
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { URL, fileURLToPath } from 'url';
import { gzipSync } from 'zlib';

// ESM import 提升后，这些 handler 会在任何路由处理前注册
process.on('uncaughtException', (err, origin) => {
  console.error('\n💥 UNCAUGHT at', origin);
  console.error(err?.stack || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('\n💥 UNHANDLED REJECTION:', reason?.stack || reason);
});

// ======= 基础配置 =======
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
// 多级降级: /tmp → /data → TMPDIR → ROOT/data（Trae/Railway/本地全覆盖）
const DATA_CANDIDATES = [
  '/tmp/toolvault-data',                              // Trae FunctionWeb /tmp 可写
  '/data/toolvault-data',                             // Railway 持久化卷
  path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'toolvault-data'),
  path.join(process.env.DATA_DIR || '/data', 'toolvault-data'),
  path.join(ROOT, 'data'),                            // 本地开发兜底
];
let DATA_DIR = null;
for (const candidate of DATA_CANDIDATES) {
  try {
    if (!fs.existsSync(candidate)) fs.mkdirSync(candidate, { recursive: true });
    fs.writeFileSync(path.join(candidate, '.write_test'), 'ok');
    fs.unlinkSync(path.join(candidate, '.write_test'));
    DATA_DIR = candidate;
    break;
  } catch (e) {
    console.warn(`⚠️ ${candidate} 不可写 (${e.code})，尝试下一个`);
  }
}
if (!DATA_DIR) { console.error('💥 无可用可写目录！'); process.exit(1); }
console.log(`📁 DATA_DIR=${DATA_DIR}`);
const STATIC_DIR = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 3099);
const HOST = process.env.HOST || '0.0.0.0';

const DEFAULT_CATEGORIES = [
  { id: 'media', name: '影音', icon: 'mdi-video', color: '#ef4444' },
  { id: 'hardware', name: '硬件', icon: 'mdi-microchip', color: '#f59e0b' },
  { id: 'software', name: '软件', icon: 'mdi-apps', color: '#10b981' },
  { id: 'daily', name: '日常', icon: 'mdi-home', color: '#3b82f6' },
  { id: 'dev', name: '开发', icon: 'mdi-code-tags', color: '#8b5cf6' },
  { id: 'ai', name: 'AI 工具', icon: 'mdi-robot-outline', color: '#06b6d4' },
];
const CATEGORY_COLORS = ['#ef4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#06b6d4','#ec4899','#f97316','#14b8a6','#6366f1'];
const CATEGORY_ICONS = ['mdi-video','mdi-microchip','mdi-apps','mdi-home','mdi-code-tags','mdi-robot-outline','mdi-gamepad-variant','mdi-book-open','mdi-camera','mdi-music','mdi-shopping','mdi-car','mdi-flight','mdi-food','mdi-medical-bag','mdi-bank','mdi-email','mdi-phone','mdi-calendar','mdi-chart-box'];

const DEFAULT_TOOLS = [
  { id: 't1', name: 'OBS Studio', category: 'media', tags: ['直播','录屏'], link: 'https://obsproject.com', note: '开源直播录屏软件' },
  { id: 't2', name: 'Arduino IDE', category: 'hardware', tags: ['开发板'], link: 'https://www.arduino.cc', note: 'Arduino 官方 IDE' },
  { id: 't3', name: 'VS Code', category: 'dev', tags: ['编辑器','IDE'], link: 'https://code.visualstudio.com', note: '微软代码编辑器' },
  { id: 't4', name: 'ChatGPT', category: 'ai', tags: ['AI','LLM'], link: 'https://chat.openai.com', note: 'OpenAI 对话模型' },
  { id: 't5', name: 'Notion', category: 'daily', tags: ['笔记'], link: 'https://www.notion.so', note: '全能笔记' },
  { id: 't6', name: 'Docker', category: 'dev', tags: ['容器'], link: 'https://www.docker.com', note: '容器化部署' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

// ======= 存储层 =======
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(file, fallback) {
  try {
    const p = path.join(DATA_DIR, file);
    if (!fs.existsSync(p)) return fallback;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch { return fallback; }
}

function writeJSON(file, obj) {
  ensureDataDir();
  const p = path.join(DATA_DIR, file);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
}

function sha256hex(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function randomToken(len = 32) {
  return crypto.randomBytes(len).toString('hex');
}

// ======= 数据初始化 =======
function ensureInit() {
  ensureDataDir();
  const cfg = readJSON('config.json', null);
  if (!cfg) {
    writeJSON('config.json', {
      passwordHash: sha256hex('tv-login-2024'),
      feishu: null,
      mainDeviceId: null,
    });
    console.log('📝 Created fresh config.json with default password');
  } else {
    // 迁移: 老版本用 md5 (32位)，新版本用 sha256 (64位)
    const h = cfg.passwordHash || '';
    console.log(`🔍 Config check: hash="${h.slice(0,8)}..." len=${h.length}`);
    const needsFix = !h || h.length !== 64 || !/^[a-f0-9]{64}$/i.test(h);
    if (needsFix) {
      console.log('⚠️ MIGRATING old password hash → sha256("tv-login-2024")');
      cfg.passwordHash = sha256hex('tv-login-2024');
      writeJSON('config.json', cfg);
      console.log('✅ Migration done');
    } else {
      console.log('✅ Password hash OK (sha256)');
    }
  }
  // 从同目录 seed-1000.json 读取初始数据（如果存在）
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const seedFile = path.join(__dirname, 'seed-1000.json');
  let seedCategories = null, seedTools = null;
  try {
    if (fs.existsSync(seedFile)) {
      const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
      seedCategories = seed.categories || null;
      seedTools = seed.tools || null;
      console.log(`🌱 Loaded seed: ${(seedTools||[]).length} tools, ${(seedCategories||[]).length} categories`);
    }
  } catch (e) { console.warn('⚠️ seed file read fail:', e.message); }
  if (!fs.existsSync(path.join(DATA_DIR, 'tools.json'))) writeJSON('tools.json', seedTools || DEFAULT_TOOLS);
  if (!fs.existsSync(path.join(DATA_DIR, 'categories.json'))) writeJSON('categories.json', seedCategories || DEFAULT_CATEGORIES);
  if (!fs.existsSync(path.join(DATA_DIR, 'sessions.json'))) writeJSON('sessions.json', []);
  if (!fs.existsSync(path.join(DATA_DIR, 'versions.json'))) writeJSON('versions.json', []);
  if (!fs.existsSync(path.join(DATA_DIR, 'devices.json'))) writeJSON('devices.json', []);
}

// ======= 设备指纹（简易） =======
function makeDeviceLabel(req) {
  const ua = (req.headers['user-agent'] || 'unknown').slice(0, 60);
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(':').pop();
  let kind = '💻 Desktop';
  if (/Mobile|Android|iPhone|iPad/i.test(ua)) kind = '📱 Mobile';
  else if (/iPad/i.test(ua)) kind = '📱 iPad';
  else if (/Mac OS X/i.test(ua)) kind = '🍎 Mac';
  else if (/Windows/i.test(ua)) kind = '🪟 Windows';
  else if (/Linux/i.test(ua)) kind = '🐧 Linux';
  return { kind, ua, ip };
}

// ======= Session 工具 =======
function findSession(token) {
  const sessions = readJSON('sessions.json', []);
  return sessions.find(s => s.token === token && s.expiresAt > Date.now());
}

function createSession(req, loginType = 'password', feishuUid = null) {
  const sessions = readJSON('sessions.json', []);
  const devices = readJSON('devices.json', []);
  const cfg = readJSON('config.json', {});
  const devInfo = makeDeviceLabel(req);

  const deviceId = crypto.createHash('sha256').update(devInfo.ua + '|' + devInfo.ip + '|' + loginType + '|toolvault').digest('hex').slice(0, 24);
  const existingDevice = devices.find(d => d.deviceId === deviceId);

  const session = {
    token: randomToken(32),
    deviceId,
    loginType, // 'password' | 'feishu'
    feishuUid,
    label: `${devInfo.kind} · ${devInfo.ua.slice(0, 30)}`,
    ua: devInfo.ua,
    ip: devInfo.ip,
    createdAt: Date.now(),
    expiresAt: Date.now() + 365 * 24 * 3600 * 1000, // 1 年
  };

  sessions.push(session);
  writeJSON('sessions.json', sessions);

  // 设备登记
  if (!existingDevice) {
    devices.push({
      deviceId,
      label: session.label,
      kind: devInfo.kind,
      feishuBound: !!feishuUid,
      isMain: devices.length === 0 ? true : false, // 第一个设备自动主设备
      firstLoginAt: session.createdAt,
      lastActiveAt: session.createdAt,
    });
  } else {
    existingDevice.label = session.label;
    existingDevice.lastActiveAt = session.createdAt;
    if (feishuUid) existingDevice.feishuBound = true;
  }
  writeJSON('devices.json', devices);

  // 主设备 ID 同步
  if (!cfg.mainDeviceId) {
    cfg.mainDeviceId = devices.find(d => d.isMain)?.deviceId || deviceId;
    writeJSON('config.json', cfg);
  }

  return session;
}

function revokeSession(token) {
  const sessions = readJSON('sessions.json', []).filter(s => s.token !== token);
  writeJSON('sessions.json', sessions);
}

function revokeDeviceSessions(deviceId) {
  const sessions = readJSON('sessions.json', []).filter(s => s.deviceId !== deviceId);
  writeJSON('sessions.json', sessions);
}


// ======= DEBUG ENDPOINT =======
function getDebugInfo() {
  return {
    ok: true,
    node: process.version,
    platform: process.platform,
    DATA_DIR: DATA_DIR,
    dataDirExists: fs.existsSync(DATA_DIR),
    dataDirWritable: (() => { try { fs.writeFileSync(path.join(DATA_DIR, '.write_test'), 'ok'); fs.unlinkSync(path.join(DATA_DIR, '.write_test')); return true; } catch(e) { return false; } })(),
    files: fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR) : [],
    configExists: fs.existsSync(path.join(DATA_DIR, 'config.json')),
    configHash: (() => { try { const c = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')); return c.passwordHash ? c.passwordHash.slice(0,16)+'...' : 'NO HASH'; } catch(e) { return 'ERR: '+e.message; } })(),
    expectedHash: crypto.createHash('sha256').update('tv-login-2024').digest('hex').slice(0,16)+'...',
    port: PORT,
  };
}

// ======= 路由调度 =======
function readBody(req) {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', () => {
      if (!b || !b.trim()) { resolve({}); return; }
      try { resolve(JSON.parse(b.trim())); }
      catch (e) {
        console.error('readBody parse FAIL, raw:', JSON.stringify(b.slice(0, 100)));
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Credentials': 'true',
  });
  res.end(body);
}

function sendHTML(res, status, html, redirect = null) {
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  };
  if (redirect) headers['Location'] = redirect;
  res.writeHead(status, headers);
  res.end(html);
}

function gzipMaybe(res, data, ext) {
  const compressible = new Set(['html','js','mjs','css','json','svg','map','txt']);
  if (compressible.has(ext) && data.length > 256) {
    res.setHeader('Content-Encoding', 'gzip');
    return gzipSync(data);
  }
  return data;
}

function serveStaticFile(req, res, urlPath) {
  let p = urlPath === '/' ? '/index.html' : urlPath;
  try { p = decodeURIComponent(p); } catch {}
  let fp = path.join(STATIC_DIR, p);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(STATIC_DIR, 'index.html');

  if (!fs.existsSync(fp)) return false;
  const ext = (fp.split('.').pop() || '').toLowerCase();
  const mime = MIME['.' + ext] || 'application/octet-stream';
  const data = fs.readFileSync(fp);
  const out = gzipMaybe(res, data, ext);
  res.writeHead(200, {
    'Content-Type': mime,
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': ext === 'html' ? 'no-cache' : 'public, max-age=86400',
  });
  res.end(out);
  return true;
}

async function route(req, res) {
  const url = new URL(req.url, 'http://' + req.headers.host);
  const p = url.pathname;
  const q = url.searchParams;

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    });
    return res.end();
  }

  // ===== Auth =====
  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const cfg = readJSON('config.json', {});
    const hash = sha256hex(body.password || '');
    if (hash === cfg.passwordHash) {
      const session = createSession(req, 'password');
      // 清理过期 session
      const sessions = readJSON('sessions.json', []).filter(s => s.expiresAt > Date.now());
      writeJSON('sessions.json', sessions);
      return sendJSON(res, 200, { ok: true, token: session.token, feishuEnabled: !!cfg.feishu });
    }
    return sendJSON(res, 401, { ok: false, error: '密码错误' });
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    const body = await readBody(req);
    const token = body.token || (req.headers.authorization || '').replace('Bearer ', '');
    if (token) revokeSession(token);
    return sendJSON(res, 200, { ok: true });
  }

  if (p === '/api/auth/check' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = findSession(token);
    const cfg = readJSON('config.json', {});
    if (!session) return sendJSON(res, 200, { ok: true, authenticated: false, feishuEnabled: !!cfg.feishu });
    // 更新设备活跃
    const devices = readJSON('devices.json', []);
    const dev = devices.find(d => d.deviceId === session.deviceId);
    if (dev) { dev.lastActiveAt = Date.now(); writeJSON('devices.json', devices); }
    return sendJSON(res, 200, {
      ok: true,
      authenticated: true,
      deviceId: session.deviceId,
      feishuBound: !!session.feishuUid,
      loginType: session.loginType,
      feishuEnabled: !!cfg.feishu,
      feishuUid: session.feishuUid,
    });
  }

  // 改密码
  if (p === '/api/auth/change-password' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = findSession(token);
    if (!session) return sendJSON(res, 401, { ok: false, error: '未登录' });
    const body = await readBody(req);
    const cfg = readJSON('config.json', {});
    const oldHash = sha256hex(body.oldPassword || '');
    if (oldHash !== cfg.passwordHash) return sendJSON(res, 400, { ok: false, error: '原密码错误' });
    cfg.passwordHash = sha256hex(body.newPassword || '');
    writeJSON('config.json', cfg);
    return sendJSON(res, 200, { ok: true });
  }

  // ===== 飞书 OAuth 入口 =====
  if (p === '/api/auth/feishu/login' && req.method === 'GET') {
    const cfg = readJSON('config.json', {});
    if (!cfg.feishu || !cfg.feishu.appId) {
      return sendJSON(res, 404, { ok: false, error: '飞书未配置' });
    }
    const redirectUri = encodeURIComponent((req.headers['x-forwarded-proto'] || 'http') + '://' + req.headers.host + '/api/auth/feishu/callback');
    const state = randomToken(16);
    const authUrl = `https://open.feishu.cn/open-apis/authen/v1/authorize?app_id=${cfg.feishu.appId}&redirect_uri=${redirectUri}&state=${state}`;
    res.writeHead(302, { 'Location': authUrl });
    return res.end();
  }

  if (p === '/api/auth/feishu/callback' && req.method === 'GET') {
    const code = q.get('code');
    const state = q.get('state');
    const cfg = readJSON('config.json', {});
    if (!cfg.feishu || !code) {
      return sendHTML(res, 400, '<h1>飞书登录失败</h1><p>未配置或无 code</p>');
    }
    // 换 user_access_token (需要网络 — 如果无网络回退错误)
    try {
      const tokenRes = await new Promise((resolve, reject) => {
        const u = new URL('https://open.feishu.cn/open-apis/authen/v1/access_token');
        const postData = JSON.stringify({
          grant_type: 'authorization_code',
          code,
        });
        const hreq = http.request({
          hostname: u.hostname, path: u.pathname + u.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': Buffer.byteLength(postData),
            'Authorization': `Basic ${Buffer.from(`${cfg.feishu.appId}:${cfg.feishu.appSecret}`).toString('base64')}`,
          },
        }, resolve);
        hreq.on('error', reject);
        hreq.write(postData);
        hreq.end();
      });
      let body = '';
      tokenRes.on('data', c => body += c);
      tokenRes.on('end', async () => {
        let json; try { json = JSON.parse(body); } catch { return sendHTML(res, 500, `<h1>飞书响应解析失败</h1><pre>${body}</pre>`); }
        const accessToken = json?.data?.access_token;
        if (!accessToken) return sendHTML(res, 500, `<h1>飞书未返回 access_token</h1><pre>${body}</pre>`);

        // 取 user info
        const infoRes = await new Promise((resolve, reject) => {
          const hreq = http.request({
            hostname: 'open.feishu.cn', path: '/open-apis/authen/v1/user_info',
            method: 'GET', headers: { 'Authorization': `Bearer ${accessToken}` },
          }, resolve);
          hreq.on('error', reject);
          hreq.end();
        });
        let infoBody = '';
        infoRes.on('data', c => infoBody += c);
        infoRes.on('end', () => {
          let info; try { info = JSON.parse(infoBody); } catch { return sendHTML(res, 500, '<h1>user_info 解析失败</h1>'); }
          const uid = info?.data?.sub || info?.data?.open_id || 'feishu-user';
          const session = createSession(req, 'feishu', uid);
          // 回前端: 写 cookie + 跳转首页
          res.writeHead(302, {
            'Set-Cookie': `tv_token=${session.token}; Path=/; Max-Age=31536000; SameSite=Lax`,
            'Location': '/?feishu_ok=1',
          });
          res.end();
        });
      });
    } catch (e) {
      return sendHTML(res, 502, `<h1>飞书网络错误</h1><p>${e.message}</p>`);
    }
    return;
  }

  // ===== Tools =====
  if (p === '/api/tools' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false, error: '未登录' });
    return sendJSON(res, 200, { ok: true, tools: readJSON('tools.json', []), categories: readJSON('categories.json', DEFAULT_CATEGORIES) });
  }

  // ===== Categories (自定义) =====
  if (p === '/api/categories' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false, error: '未登录' });
    return sendJSON(res, 200, { ok: true, categories: readJSON('categories.json', DEFAULT_CATEGORIES) });
  }

  if (p === '/api/categories' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false, error: '未登录' });
    const body = await readBody(req);
    const cats = readJSON('categories.json', DEFAULT_CATEGORIES);
    if (body.action === 'add' && body.name) {
      const id = (body.name || '').trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '_').replace(/^_+|_+$/g, '') || 'cat_' + Date.now().toString(36);
      if (cats.find(c => c.id === id)) return sendJSON(res, 400, { ok: false, error: '分类已存在' });
      const color = body.color || CATEGORY_COLORS[cats.length % CATEGORY_COLORS.length];
      const icon = body.icon || CATEGORY_ICONS[cats.length % CATEGORY_ICONS.length];
      const newCat = { id, name: body.name.trim(), icon, color };
      cats.push(newCat);
      writeJSON('categories.json', cats);
      return sendJSON(res, 200, { ok: true, categories: cats });
    }
    if (body.action === 'delete' && body.id) {
      if (DEFAULT_CATEGORIES.find(c => c.id === body.id)) return sendJSON(res, 400, { ok: false, error: '内置分类不可删除' });
      const tools = readJSON('tools.json', []);
      const inUse = tools.some(t => t.category === body.id);
      if (inUse) return sendJSON(res, 400, { ok: false, error: '该分类下还有工具，请先清理' });
      const filtered = cats.filter(c => c.id !== body.id);
      writeJSON('categories.json', filtered);
      return sendJSON(res, 200, { ok: true, categories: filtered });
    }
    if (body.action === 'update' && body.id) {
      const idx = cats.findIndex(c => c.id === body.id);
      if (idx < 0) return sendJSON(res, 404, { ok: false, error: '分类不存在' });
      if (body.name) cats[idx].name = body.name.trim();
      if (body.color) cats[idx].color = body.color;
      if (body.icon) cats[idx].icon = body.icon;
      writeJSON('categories.json', cats);
      return sendJSON(res, 200, { ok: true, categories: cats });
    }
    return sendJSON(res, 400, { ok: false, error: 'action 支持 add/delete/update' });
  }

  if (p === '/api/tools' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false, error: '未登录' });
    const body = await readBody(req);
    if (body.action === 'save' && Array.isArray(body.tools)) {
      writeJSON('tools.json', body.tools);
      autoSnapshot(body.tools);
      return sendJSON(res, 200, { ok: true });
    }
    if (body.action === 'import' && Array.isArray(body.items)) {
      const all = readJSON('tools.json', []);
      let added = 0;
      for (const raw of body.items) {
        const name = (raw.name || raw.title || '').trim();
        if (!name) continue;
        all.push({
          id: 't' + Date.now() + Math.random().toString(36).slice(2, 6),
          name, category: autoClassify(name, raw.description || raw.note || ''),
          tags: (raw.tags || '').split(/[,，\s]+/).filter(Boolean),
          link: raw.link || raw.url || '',
          note: raw.description || raw.note || '',
        });
        added++;
      }
      writeJSON('tools.json', all);
      autoSnapshot(all);
      return sendJSON(res, 200, { ok: true, added });
    }
    return sendJSON(res, 400, { ok: false });
  }

  // auto-classify
  if (p === '/api/auto-classify' && req.method === 'POST') {
    const body = await readBody(req);
    return sendJSON(res, 200, { ok: true, category: autoClassify(body.name || '', body.description || '') });
  }

  // ===== Versions =====
  if (p === '/api/versions' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false });
    return sendJSON(res, 200, { ok: true, versions: readJSON('versions.json', []) });
  }

  if (p === '/api/versions' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!findSession(token)) return sendJSON(res, 401, { ok: false });
    const body = await readBody(req);
    if (body.action === 'restore') {
      const versions = readJSON('versions.json', []);
      const target = versions.find(v => v.id === body.id);
      if (!target) return sendJSON(res, 404, { ok: false, error: '版本不存在' });
      const current = readJSON('tools.json', []);
      autoSnapshot(current);
      writeJSON('tools.json', target.dbSnapshot);
      autoSnapshot(target.dbSnapshot);
      return sendJSON(res, 200, { ok: true });
    }
    if (body.action === 'create') {
      autoSnapshot(readJSON('tools.json', []), body.description || '手动快照');
      return sendJSON(res, 200, { ok: true });
    }
  }

  // ===== Devices =====
  if (p === '/api/devices' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = findSession(token);
    if (!session) return sendJSON(res, 401, { ok: false });
    const sessions = readJSON('sessions.json', []).filter(s => s.expiresAt > Date.now());
    const devices = readJSON('devices.json', []);
    const cfg = readJSON('config.json', {});
    const out = devices.map(d => ({
      deviceId: d.deviceId,
      label: d.label,
      kind: d.kind,
      isMain: d.deviceId === cfg.mainDeviceId,
      feishuBound: d.feishuBound,
      isCurrent: d.deviceId === session.deviceId,
      lastActiveAt: d.lastActiveAt,
      firstLoginAt: d.firstLoginAt,
      sessions: sessions.filter(s => s.deviceId === d.deviceId).length,
    }));
    return sendJSON(res, 200, { ok: true, devices: out, currentDeviceId: session.deviceId, mainDeviceId: cfg.mainDeviceId });
  }

  if (p === '/api/devices' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = findSession(token);
    if (!session) return sendJSON(res, 401, { ok: false });
    const body = await readBody(req);

    if (body.action === 'kick') {
      // 下线某个设备的所有 session（包括主设备也允许 — 彻底踢下线）
      revokeDeviceSessions(body.deviceId);
      // 如果下线的是主设备，自动把剩下最活跃的设备设为主设备
      const cfg = readJSON('config.json', {});
      const devices = readJSON('devices.json', []);
      if (body.deviceId === cfg.mainDeviceId) {
        const alive = devices.filter(d => d.deviceId !== body.deviceId).sort((a, b) => b.lastActiveAt - a.lastActiveAt);
        cfg.mainDeviceId = alive[0]?.deviceId || null;
        writeJSON('config.json', cfg);
        devices.forEach(d => d.isMain = d.deviceId === cfg.mainDeviceId);
        writeJSON('devices.json', devices);
      }
      return sendJSON(res, 200, { ok: true });
    }

    if (body.action === 'set-main') {
      const cfg = readJSON('config.json', {});
      const devices = readJSON('devices.json', []);
      cfg.mainDeviceId = body.deviceId;
      writeJSON('config.json', cfg);
      devices.forEach(d => d.isMain = d.deviceId === body.deviceId);
      writeJSON('devices.json', devices);
      return sendJSON(res, 200, { ok: true });
    }
  }

  // ===== Feishu config (bind / unbind) =====
  if (p === '/api/auth/feishu/bind' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = findSession(token);
    if (!session) return sendJSON(res, 401, { ok: false });
    const body = await readBody(req);
    const cfg = readJSON('config.json', {});
    cfg.feishu = body.feishu || null; // { appId, appSecret } 由用户配置
    writeJSON('config.json', cfg);
    return sendJSON(res, 200, { ok: true, feishuEnabled: !!cfg.feishu });
  }

  // ===== 静态资源 fallback =====
  if (serveStaticFile(req, res, p)) return;

  sendJSON(res, 404, { ok: false, error: 'not found' });
}

// ======= 辅助函数 =======
const KEYWORD_MAP = {
  media: ['视频','音频','剪辑','播放器','obs','stream','录屏','直播'],
  hardware: ['开发板','arduino','stm32','传感器','示波器','pcb','硬件','芯片','嵌入式','单片机'],
  dev: ['vscode','github','docker','python','编译','调试','ide','terminal','编程','代码'],
  ai: ['gpt','chat','ai','llm','模型','claude','gemini','copilot','人工智能'],
  daily: ['浏览器','笔记','密码','云盘','邮箱','日历','翻译','词典'],
  software: ['office','wps','pdf','压缩','输入法','杀毒','微信','钉钉','飞书','qq'],
};
function autoClassify(name, desc = '') {
  const text = (name + ' ' + desc).toLowerCase();
  for (const [cat, ks] of Object.entries(KEYWORD_MAP)) {
    if (ks.some(k => text.includes(k.toLowerCase()))) return cat;
  }
  return 'software';
}

function autoSnapshot(tools, description = 'auto') {
  try {
    const versions = readJSON('versions.json', []);
    versions.unshift({
      id: 's' + Date.now().toString(36),
      timestamp: Date.now(),
      description,
      toolsCount: tools.length,
      dbSnapshot: tools,
    });
    if (versions.length > 20) versions.pop(); // Railway 上 50 个太大，降到 20
    writeJSON('versions.json', versions);
  } catch (e) {
    // 快照失败不阻塞主流程（save/import 仍要成功）
    console.warn('autoSnapshot failed:', e.message);
  }
}

// ======= 启动 =======
ensureInit();
const server = http.createServer((req, res) => route(req, res).catch(e => {
  const log = `[${new Date().toISOString()}] ${req.method} ${req.url}\n${e.stack || e.message}\n---\n`;
  try { fs.appendFileSync(path.join(DATA_DIR, 'error.log'), log); } catch {}
  console.error('Route error:', log);
  sendJSON(res, 500, { ok: false, error: 'internal' });
}));
server.listen(PORT, HOST, () => {
  console.log(`\n  ToolVault running → http://${HOST}:${PORT}`);
  console.log(`  Data dir: ${DATA_DIR}`);
  console.log(`  Static:   ${STATIC_DIR}  (exists=${fs.existsSync(STATIC_DIR)})`);
  console.log(`  Default pwd: tv-login-2024  (change via /api/auth/change-password)\n`);
});
