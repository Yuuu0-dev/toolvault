// secrets.js — 加载敏感配置（从环境变量或 data/_cfg.js）
import { existsSync } from 'fs';
import { pathToFileURL, fileURLToPath } from 'url';
import { join, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function loadSecrets() {
  const cfgPath = join(__dirname, '..', 'data', '_cfg.js');
  if (existsSync(cfgPath)) {
    try {
      const mod = await import(pathToFileURL(cfgPath).href);
      if (mod.default) Object.assign(process.env, mod.default);
    } catch (e) {
      console.warn('[SECRETS] _cfg.js 加载失败:', e.message);
    }
  }
  // 默认值（生产环境必须在 _cfg.js 覆盖）
  if (!process.env.ADMIN_TOKEN) process.env.ADMIN_TOKEN = 'tv-default-change-me';
  if (!process.env.SESSION_SECRET) process.env.SESSION_SECRET = 'tv-session-secret-change-me';
  if (!process.env.LOGIN_PASSWORD) process.env.LOGIN_PASSWORD = 'tv-login-2024';
}
