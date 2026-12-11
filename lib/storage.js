// storage.js — 文件系统存储（单文件 JSON）
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));

// 多路径 fallback：优先用 /tmp（只读沙箱里唯一可写），否则用 __dirname/data
let DATA_DIR = join(__dirname, '..', 'data');
const CANDIDATES = [DATA_DIR, '/tmp/toolvault-data', join(__dirname, 'data')];
for (const p of CANDIDATES) {
  try {
    if (!existsSync(p)) mkdirSync(p, { recursive: true });
    DATA_DIR = p;
    break;
  } catch { /* 继续试下一个 */ }
}

const DB_FILE = join(DATA_DIR, 'tools.json');
const VERSION_FILE = join(DATA_DIR, 'versions.json');

// 默认分类定义
export const DEFAULT_CATEGORIES = [
  { id: 'media', name: '影音', icon: 'mdi-video', color: '#ec4899' },
  { id: 'hardware', name: '硬件', icon: 'mdi-motherboard', color: '#f97316' },
  { id: 'software', name: '软件', icon: 'mdi-apps', color: '#3b82f6' },
  { id: 'daily', name: '日常', icon: 'mdi-home', color: '#10b981' },
  { id: 'dev', name: '开发', icon: 'mdi-code-tags', color: '#8b5cf6' },
  { id: 'ai', name: 'AI工具', icon: 'mdi-robot', color: '#06b6d4' }
];

// 工具数据结构默认值
function emptyDB() {
  return {
    version: 1,
    updatedAt: Date.now(),
    tools: [],  // { id, name, category, subCategory, description, url, tags, addedAt, updatedAt, usageCount }
    categories: DEFAULT_CATEGORIES
  };
}

export function loadDB() {
  try {
    if (!existsSync(DB_FILE)) {
      const fresh = emptyDB();
      writeJSON(DB_FILE, fresh);
      return fresh;
    }
    const raw = readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('[DB READ ERROR]', e.message);
    return emptyDB();
  }
}

export function saveDB(db) {
  db.updatedAt = Date.now();
  writeJSON(DB_FILE, db);
}

export function loadVersions() {
  try {
    if (!existsSync(VERSION_FILE)) return [];
    return JSON.parse(readFileSync(VERSION_FILE, 'utf-8'));
  } catch { return []; }
}

export function saveVersions(versions) {
  writeJSON(VERSION_FILE, versions);
}

// 创建版本快照
export function createSnapshot(db, description = 'auto') {
  const versions = loadVersions();
  const snapshot = {
    id: createHash('sha256').update(`${Date.now()}-${Math.random()}`).digest('hex').slice(0, 12),
    timestamp: Date.now(),
    description,
    toolsCount: db.tools.length,
    dbSnapshot: JSON.parse(JSON.stringify(db.tools)),
    categoriesSnapshot: JSON.parse(JSON.stringify(db.categories))
  };
  versions.unshift(snapshot);
  // 只保留最近 50 个快照
  if (versions.length > 50) versions.length = 50;
  saveVersions(versions);
  return snapshot;
}

export function restoreSnapshot(snapshotId) {
  const versions = loadVersions();
  const snap = versions.find(v => v.id === snapshotId);
  if (!snap) return null;
  return {
    tools: snap.dbSnapshot,
    categories: snap.categoriesSnapshot,
    snapshot: snap
  };
}

function writeJSON(path, data) {
  const utf8NoBom = new TextEncoder();
  // Node.js fs.writeFileSync 默认为 UTF-8 无 BOM
  writeFileSync(path, JSON.stringify(data, null, 2), 'utf-8');
}

export function generateId() {
  return createHash('sha256')
    .update(`${Date.now()}-${Math.random()}-${process.pid}`)
    .digest('hex')
    .slice(0, 12);
}
