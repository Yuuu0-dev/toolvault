## ToolVault v2.0 · 完整后端版 — 公网可用 + 多设备 + 飞书一键登录

> v2.0 重大升级：从纯前端 localStorage 改为 Node.js 零依赖后端，所有设备共用一份数据。支持多设备同时登录、设备管理（踢下线/主设备切换）、飞书一键登录、密码修改。

### ✨ v2.0 新功能

| 功能 | 说明 |
|---|---|
| 🌐 **公网可部署** | 零后端依赖（server-v2.js 只用 Node.js 原生模块），支持 Railway / Render / Fly.io / Cloudflare Tunnel |
| 🖥️ **多设备同时登录** | 手机/平板/桌面都能登，自动识别设备类型（💻🪟🍎🐧📱） |
| 📱 **设备管理面板** | 查看所有登录设备、设主设备、一键踢下线某台（包括主设备自身） |
| ✈️ **飞书一键登录** | 配置 App ID/Secret 后，浏览器已登录飞书时点一下直接进入（零验证码） |
| 🔐 **密码可改** | 登录后改密码，支持多设备密码同步更新 |
| 🔄 **跨端同步** | 任何设备改了工具/标签/版本，刷新或重登就看到最新 |

### 🔑 首次密码

```
tv-login-2024
```

### 🚀 本地快速启动

```bash
# 下载解压 ToolVault-v2.0-完整后端版.zip
# 双击 start.bat   (或 node server-v2.js)
# → http://localhost:3099
# → 密码 tv-login-2024
```

### 📦 技术栈

- **后端**：Node.js 原生 http/fs/crypto（零 npm 依赖，纯单文件 server-v2.js）
- **前端**：Vue 3 + Vuetify 3 + ECharts 5（Vite 构建）
- **存储**：JSON 文件（data/*.json，自动创建）
- **飞书**：原生 OAuth 2.0

### 🔧 飞书配置（可选）

1. 飞书开放平台创建**自建应用**
2. 应用 → 安全设置 → 重定向 URL：填 `https://你的域名/api/auth/feishu/callback`（本地测试填 `http://localhost:3099/api/auth/feishu/callback`）
3. 拿到 App ID / App Secret
4. 编辑 `data/config.json` 添加 `feishu: { appId, appSecret }` 字段
5. 重启服务器 → 登录页自动出现「飞书一键登录」按钮

### 🛡️ 公网部署方案

```bash
# 方案 A：本地跑 + Cloudflare Tunnel（最快）
cloudflared tunnel --url http://localhost:3099

# 方案 B：Railway / Render / Fly.io 一键部署
# 入口命令: node server-v2.js
```

### 📁 zip 内容

```
server-v2.js     # 后端（零依赖单文件，~22 KB）
start.bat        # Windows 一键启动
README.md        # 完整使用说明
dist/            # Vite 构建产物（gzip ~626 KB）
  ├── index.html
  └── assets/    # JS/CSS 打包
```

### ✅ v1.0 保留功能

6 分类 / 三视图 / 思维导图 ECharts / JSON+CSV 导入自动分类 / 版本快照回溯
