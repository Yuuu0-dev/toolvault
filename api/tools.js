// api/tools.js — 工具 CRUD + 导入 + 搜索
import { parseBody, ok, fail } from '../lib/respond.js';
import { extractToken, setSecurityHeaders } from '../lib/security.js';
import { validateSession } from '../lib/session.js';
import { loadDB, saveDB, createSnapshot, generateId, DEFAULT_CATEGORIES } from '../lib/storage.js';

function requireAuth(req) {
  const token = extractToken(req);
  return validateSession(token);
}

export default async function handler(req, res) {
  setSecurityHeaders(res);

  const auth = requireAuth(req);

  if (req.method === 'GET') {
    if (!auth) return fail(res, '未授权', 401);
    const db = loadDB();
    return ok(res, {
      tools: db.tools,
      categories: db.categories || DEFAULT_CATEGORIES,
      updatedAt: db.updatedAt
    });
  }

  if (!auth) return fail(res, '未授权', 401);
  const body = await parseBody(req);
  if (!body) return fail(res, '无效请求体');
  const action = body.action || 'list';

  const db = loadDB();

  switch (action) {
    case 'add': {
      const tool = {
        id: generateId(),
        name: body.name?.trim() || '',
        category: body.category || 'software',
        subCategory: body.subCategory || '',
        description: body.description || '',
        url: body.url || '',
        icon: body.icon || '',
        tags: Array.isArray(body.tags) ? body.tags : [],
        addedAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0,
        rating: body.rating || 0
      };
      if (!tool.name) return fail(res, '工具名称不能为空');
      db.tools.push(tool);
      saveDB(db);
      createSnapshot(db, `新增工具: ${tool.name}`);
      return ok(res, { tool });
    }

    case 'update': {
      const idx = db.tools.findIndex(t => t.id === body.id);
      if (idx < 0) return fail(res, '工具不存在', 404);
      const old = db.tools[idx];
      const merged = { ...old, ...body.updates, updatedAt: Date.now() };
      db.tools[idx] = merged;
      saveDB(db);
      createSnapshot(db, `更新工具: ${merged.name}`);
      return ok(res, { tool: merged });
    }

    case 'delete': {
      const idx = db.tools.findIndex(t => t.id === body.id);
      if (idx < 0) return fail(res, '工具不存在', 404);
      const removed = db.tools.splice(idx, 1)[0];
      saveDB(db);
      createSnapshot(db, `删除工具: ${removed.name}`);
      return ok(res, { removed });
    }

    case 'import': {
      // 文件导入自动分类
      const items = Array.isArray(body.items) ? body.items : [];
      const added = [];
      for (const item of items) {
        if (!item.name) continue;
        const cat = autoClassify(item);
        const tool = {
          id: generateId(),
          name: item.name.trim(),
          category: item.category || cat.category,
          subCategory: cat.subCategory || '',
          description: item.description || '',
          url: item.url || '',
          icon: item.icon || '',
          tags: [...(Array.isArray(item.tags) ? item.tags : []), ...cat.tags],
          addedAt: Date.now(),
          updatedAt: Date.now(),
          usageCount: 0,
          rating: item.rating || 0,
          source: item.source || 'import'
        };
        db.tools.push(tool);
        added.push(tool);
      }
      saveDB(db);
      createSnapshot(db, `批量导入 ${added.length} 个工具`);
      return ok(res, { added, total: added.length });
    }

    case 'reorder': {
      const order = Array.isArray(body.order) ? body.order : [];
      db.tools.sort((a, b) => {
        const ai = order.indexOf(a.id);
        const bi = order.indexOf(b.id);
        if (ai < 0 && bi < 0) return 0;
        if (ai < 0) return 1;
        if (bi < 0) return -1;
        return ai - bi;
      });
      saveDB(db);
      return ok(res, {});
    }

    case 'category-add': {
      const cat = body.category;
      if (!cat?.id || !cat?.name) return fail(res, '分类 ID 和名称必填');
      if (!db.categories) db.categories = [...DEFAULT_CATEGORIES];
      if (db.categories.find(c => c.id === cat.id)) return fail(res, '分类已存在');
      db.categories.push({ icon: 'mdi-folder', color: '#64748b', ...cat });
      saveDB(db);
      createSnapshot(db, `新增分类: ${cat.name}`);
      return ok(res, { category: cat });
    }

    case 'category-update': {
      if (!db.categories) db.categories = [...DEFAULT_CATEGORIES];
      const idx = db.categories.findIndex(c => c.id === body.category?.id);
      if (idx < 0) return fail(res, '分类不存在', 404);
      db.categories[idx] = { ...db.categories[idx], ...body.category };
      saveDB(db);
      return ok(res, { category: db.categories[idx] });
    }

    default:
      return fail(res, '未知操作', 400);
  }
}

// 自动分类逻辑
function autoClassify(item) {
  const name = (item.name || '').toLowerCase();
  const desc = (item.description || '').toLowerCase();
  const text = `${name} ${desc}`;

  const rules = [
    { cat: 'media', keywords: ['视频', '音频', '音乐', '播放器', '剪辑', '录屏', 'obs', 'youtube', 'spotify', 'netflix', 'vlc', 'ffmpeg', 'audio', 'video', 'media', 'stream', 'record', 'edit'], tags: ['自动-影音'] },
    { cat: 'hardware', keywords: ['开发板', 'arduino', 'stm32', '树莓派', 'raspberry', '传感器', '示波器', '万用表', '焊台', 'altium', 'pcb', '原理图', 'gerber', '硬件', '模组', '芯片'], tags: ['自动-硬件'] },
    { cat: 'dev', keywords: ['vscode', 'intellij', 'github', 'git', 'docker', 'vpn', 'node', 'python', 'java', '编译', '调试', 'ide', 'terminal', 'shell', '开发', 'api', '框架', '代码'], tags: ['自动-开发'] },
    { cat: 'ai', keywords: ['gpt', 'chat', 'ai', 'llm', '模型', 'prompt', 'claude', 'gemini', 'stable diffusion', 'comfyui', 'notebooklm', 'copilot'], tags: ['自动-AI'] },
    { cat: 'daily', keywords: ['浏览器', '笔记', '密码', '云盘', '邮箱', '日历', 'todo', '记账', '购物', '外卖', '打车', '地图', '翻译', '词典'], tags: ['自动-日常'] },
    { cat: 'software', keywords: ['office', 'wps', 'pdf', '压缩', '解压', '输入法', '杀毒', '清理', '安装', '驱动', '浏览器', '通讯', '微信', 'qq', '钉钉', '飞书'], tags: ['自动-软件'] }
  ];

  for (const rule of rules) {
    if (rule.keywords.some(k => text.includes(k))) {
      return { category: rule.cat, tags: rule.tags };
    }
  }
  return { category: 'software', tags: ['自动-默认'] };
}
