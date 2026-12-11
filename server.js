// ToolVault — 生产/本地统一服务器
import http from 'http';
import { URL, pathToFileURL, fileURLToPath } from 'url';
import { readFileSync, existsSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { gzipSync } from 'zlib';
import { loadSecrets } from './lib/secrets.js';
import { checkRate, getClientIP } from './lib/rateLimit.js';
import { setSecurityHeaders, setCSP, isBot } from './lib/security.js';

await loadSecrets();

const __dirname = dirname(fileURLToPath(import.meta.url));
// 生产部署时 vite 产物在 dist/public/（由 build.sh 拷入）；本地开发时在 dist/ 根
const STATIC_DIR = join(__dirname, existsSync(join(__dirname, 'public')) ? 'public' : 'dist');
const PORT = Number(process.env.PORT || 8000);

// 路由表
const API_ROUTES = {
  'auth.js': ['/api/auth'],
  'tools.js': ['/api/tools'],
  'versions.js': ['/api/versions'],
};

const routeHandlers = new Map();

async function loadApiHandlers() {
  const apiDir = join(__dirname, 'api');
  for (const [file, paths] of Object.entries(API_ROUTES)) {
    const f = join(apiDir, file);
    if (existsSync(f)) {
      const mod = await import(pathToFileURL(f).href);
      for (const p of paths) routeHandlers.set(p, mod.default);
    }
  }
}

// MIME
const MIME = {
  html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', ico: 'image/x-icon',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', webp: 'image/webp',
  webm: 'video/webm', mp4: 'video/mp4', map: 'application/json',
};

const gzCache = new Map();
const COMPRESSIBLE = new Set(['html', 'js', 'mjs', 'css', 'json', 'svg', 'map', 'txt']);

function serveStatic(req, res, urlPath) {
  let decoded = urlPath;
  try { decoded = decodeURIComponent(urlPath); } catch { decoded = urlPath; }

  let filePath;
  if (existsSync(STATIC_DIR)) {
    filePath = join(STATIC_DIR, decoded === '/' ? 'index.html' : decoded);
    if (!existsSync(filePath)) filePath = join(STATIC_DIR, 'index.html');
  } else {
    // 开发态回退到源码目录
    filePath = join(__dirname, decoded === '/' ? 'index.html' : decoded);
    if (!existsSync(filePath)) filePath = join(__dirname, 'index.html');
  }

  if (!existsSync(filePath)) return false;

  try {
    if (statSync(filePath).isDirectory()) {
      const idx = join(filePath, 'index.html');
      filePath = existsSync(idx) ? idx : join(STATIC_DIR, 'index.html');
    }
  } catch { filePath = join(STATIC_DIR, 'index.html'); }
  try { if (statSync(filePath).isDirectory()) return false; } catch { return false; }

  const ext = (filePath.split('.').pop() || '').toLowerCase();
  let stat;
  try { stat = statSync(filePath); } catch { return false; }

  // Bot 拦截：爬虫直接返回 403
  if (isBot(req) && ext === 'html') {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  const isHashed = /[-.][A-Za-z0-9_-]{8,}\.(js|mjs|css|woff2?|ttf|eot)$/.test(filePath);
  const cacheControl = ext === 'html'
    ? 'no-store'
    : isHashed ? 'public, max-age=31536000, immutable' : 'public, max-age=86400';

  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', etag);
  setSecurityHeaders(res);
  if (ext === 'html') setCSP(res);

  if (req.headers['if-none-match'] === etag) { res.statusCode = 304; return res.end(); }

  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');

  try {
    let body;
    const canGzip = COMPRESSIBLE.has(ext)
      && stat.size > 1024
      && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (canGzip) {
      const cached = gzCache.get(filePath);
      if (cached && cached.hash === etag) {
        body = cached.buf;
      } else {
        body = gzipSync(readFileSync(filePath), { level: 6 });
        gzCache.set(filePath, { hash: etag, buf: body });
      }
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
    } else {
      body = readFileSync(filePath);
    }
    res.setHeader('Content-Length', body.length);
    res.end(body);
  } catch (e) {
    console.error('[STATIC ERROR]', urlPath, e.message);
    res.statusCode = 500; res.end('Internal Server Error');
  }
  return true;
}

async function handleRequest(req, res) {
  const parsed = new URL(req.url, `http://${req.headers.host}`);
  const urlPath = parsed.pathname;
  const ip = getClientIP(req);

  // 全局限流
  const global = checkRate('global', ip, { max: 300, windowMs: 60_000 });
  if (!global.allowed) {
    res.setHeader('Retry-After', String(global.retryAfter));
    res.writeHead(429, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('请求过于频繁');
  }

  // Bot UA 拦截（非 API 页面）
  if (isBot(req) && !urlPath.startsWith('/api/')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Access Denied');
  }

  // API 路由
  const handler = routeHandlers.get(urlPath);
  if (handler) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      if (chunks.length) req.body = Buffer.concat(chunks);
      try { await handler(req, res); }
      catch (e) {
        console.error('[API ERROR]', urlPath, e);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Internal server error' }));
      }
    });
    return;
  }

  // 静态 / SPA
  if (!serveStatic(req, res, urlPath)) {
    res.writeHead(404); res.end('Not Found');
  }
}

async function start() {
  await loadApiHandlers();
  http.createServer(handleRequest).listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 ToolVault server: http://localhost:${PORT}`);
    console.log(`   API: ${[...routeHandlers.keys()].join(', ')}`);
    console.log(`   STATIC: ${existsSync(STATIC_DIR) ? STATIC_DIR : 'dev mode (no dist)'}\n`);
  });
}

start().catch(console.error);
