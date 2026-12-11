// ToolVault 前端 API 层 — fetch('/api/*') 版
// 后端: server-v2.js (Node.js 零依赖单文件)
// =====================================================================

const CATEGORIES = [
  { id: 'media', name: '影音', icon: 'mdi-video', color: '#ef4444' },
  { id: 'hardware', name: '硬件', icon: 'mdi-microchip', color: '#f59e0b' },
  { id: 'software', name: '软件', icon: 'mdi-apps', color: '#10b981' },
  { id: 'daily', name: '日常', icon: 'mdi-home', color: '#3b82f6' },
  { id: 'dev', name: '开发', icon: 'mdi-code-tags', color: '#8b5cf6' },
  { id: 'ai', name: 'AI 工具', icon: 'mdi-robot-outline', color: '#06b6d4' },
];

const KEYWORD_MAP = {
  media: ['视频','音频','剪辑','播放器','obs','stream','录屏','直播'],
  hardware: ['开发板','arduino','stm32','传感器','示波器','pcb','硬件','芯片','嵌入式','单片机'],
  dev: ['vscode','github','docker','python','编译','调试','ide','terminal','编程','代码'],
  ai: ['gpt','chat','ai','llm','模型','claude','gemini','copilot','人工智能'],
  daily: ['浏览器','笔记','密码','云盘','邮箱','日历','翻译','词典'],
  software: ['office','wps','pdf','压缩','输入法','杀毒','微信','钉钉','飞书','qq'],
};

export function autoClassify(name, desc = '') {
  const text = (name + ' ' + desc).toLowerCase();
  for (const [cat, ks] of Object.entries(KEYWORD_MAP)) {
    if (ks.some(k => text.includes(k.toLowerCase()))) return cat;
  }
  return 'software';
}

// ====== Token 存取 ======
function getToken() {
  const ls = typeof localStorage !== 'undefined' ? localStorage : null;
  // 优先从 cookie 读 (飞书 OAuth 回跳会设置)
  if (ls) {
    const lsT = ls.getItem('tv_token');
    if (lsT) return lsT;
  }
  const cookieT = (typeof document !== 'undefined' && document.cookie.match(/tv_token=([^;]+)/))?.[1];
  if (cookieT) {
    try { localStorage.setItem('tv_token', cookieT); } catch {}
    return cookieT;
  }
  return '';
}
function setToken(t) { try { localStorage.setItem('tv_token', t); } catch {} }
function clearToken() { try { localStorage.removeItem('tv_token'); } catch {} }

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { 'Authorization': 'Bearer ' + getToken() } : {}),
      ...(opts.headers || {}),
    },
    ...opts,
  });
  return res.json();
}

// ====== Auth ======
export async function apiLogin(password) {
  const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ password }) });
  if (r.ok && r.token) setToken(r.token);
  return r;
}

export async function apiLogout() {
  const t = getToken();
  if (t) await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({ token: t }) });
  clearToken();
  return { ok: true };
}

export async function apiCheckAuth() {
  return api('/api/auth/check');
}

export async function apiChangePassword(oldPwd, newPwd) {
  return api('/api/auth/change-password', {
    method: 'POST', body: JSON.stringify({ oldPassword: oldPwd, newPassword: newPwd }),
  });
}

export function apiFeishuLogin() {
  // 直接跳飞书 OAuth 入口
  window.location.href = '/api/auth/feishu/login';
}

export async function apiBindFeishu(feishu) {
  return api('/api/auth/feishu/bind', { method: 'POST', body: JSON.stringify({ feishu }) });
}

// ====== Tools ======
export async function apiGetTools() {
  return api('/api/tools');
}

export async function apiSaveTools(tools) {
  return api('/api/tools', { method: 'POST', body: JSON.stringify({ action: 'save', tools }) });
}

export async function apiImportTools(items) {
  return api('/api/tools', { method: 'POST', body: JSON.stringify({ action: 'import', items }) });
}

// ====== Versions ======
export async function apiGetVersions() {
  return api('/api/versions');
}

export async function apiRestoreVersion(id) {
  return api('/api/versions', { method: 'POST', body: JSON.stringify({ action: 'restore', id }) });
}

export async function apiCreateSnapshot(desc = '手动快照') {
  return api('/api/versions', { method: 'POST', body: JSON.stringify({ action: 'create', description: desc }) });
}

// ====== Devices ======
export async function apiGetDevices() {
  return api('/api/devices');
}

export async function apiKickDevice(deviceId) {
  return api('/api/devices', { method: 'POST', body: JSON.stringify({ action: 'kick', deviceId }) });
}

export async function apiSetMainDevice(deviceId) {
  return api('/api/devices', { method: 'POST', body: JSON.stringify({ action: 'set-main', deviceId }) });
}

// 自定义分类 API
export async function apiGetCategories() {
  const r = await api('/api/categories');
  return r.ok ? r.categories : CATEGORIES;
}
export async function apiAddCategory(name, color, icon) {
  return api('/api/categories', { method: 'POST', body: JSON.stringify({ action: 'add', name, color, icon }) });
}
export async function apiDeleteCategory(id) {
  return api('/api/categories', { method: 'POST', body: JSON.stringify({ action: 'delete', id }) });
}
export async function apiUpdateCategory(id, name, color, icon) {
  return api('/api/categories', { method: 'POST', body: JSON.stringify({ action: 'update', id, name, color, icon }) });
}

export { CATEGORIES };
