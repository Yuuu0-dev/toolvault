## ToolVault v2.0 后端版 — 完整交付包

### 🚀 快速使用

```bash
# 1. 解压 zip
# 2. 双击 start.bat  (或 node server-v2.js)
# 3. 浏览器打开 http://localhost:3099
# 4. 密码: tv-login-2024
```

### 📂 目录结构

```
toolvault-v2.0/
├── server-v2.js        # 后端（零依赖单文件）
├── start.bat           # Windows 一键启动
├── dist/               # 前端 build 产物（Vite 构建）
│   ├── index.html
│   └── assets/         # 打包后的 JS/CSS
├── data/               # 自动生成
│   ├── config.json     # 密码 hash + 飞书配置 + 主设备
│   ├── tools.json      # 你的工具清单
│   ├── versions.json   # 版本快照
│   ├── sessions.json   # 活跃登录会话
│   └── devices.json    # 登录过的设备
└── README.md
```

### ✨ 功能一览

| 功能 | 说明 |
|---|---|
| 🔐 密码登录 | 默认 `tv-login-2024`，SHA256 存储，可改 |
| 🔑 飞书一键登录 | 配置 App ID/Secret 后，浏览器已登录飞书时点一下直接进 |
| 🖥️ 多设备同时登录 | 手机/平板/桌面都能同时登，自动识别设备类型 |
| 📱 设备管理 | 查看所有登录设备、设主设备、一键踢下线某台（包括主设备） |
| 🗂️ 六大分类 + 三视图 | 卡片/列表/思维导图 |
| 📥 JSON/CSV 导入 | 自动智能分类 |
| 🕐 版本快照 | 自动 + 手动，一键恢复 |
| 🖥️ 跨端同步 | 所有设备共用同一后端 + 同一数据 |

### 🔧 飞书登录配置

1. 打开飞书开放平台 → 创建「自建应用」
2. 拿到 **App ID** 和 **App Secret**
3. 在应用的「安全设置」→「重定向 URL」里添加：
   ```
   http://localhost:3099/api/auth/feishu/callback
   ```
   （如果以后要部署到公网，改成你的公网域名）
4. 创建飞书应用：**授权回调地址必须和你部署的服务域名一致**
5. 编辑 `data/config.json`，添加：
   ```json
   {
     "passwordHash": "e6e876414884e80df0ebbd4cf1770fa89735449e3a0cf4be40b41cf612c7a2de",
     "feishu": {
       "appId": "cli_xxxxx",
       "appSecret": "xxxxxxxxxxxxxx"
     },
     "mainDeviceId": "..."
   }
   ```
   （`passwordHash` 是 `tv-login-2024` 的 SHA256；`feishu` 里填你自己的 App ID/Secret）
6. 重启服务器 → 登录页底部出现「飞书一键登录」按钮

**一键登录原理**：飞书 OAuth 授权页会检测当前浏览器是否已有飞书登录态。如果有，用户只需点一次"授权"就直接跳回 ToolVault，无需再次输密码/验证码。

### 🔄 改密码

登录后 → 顶栏设置图标（如果没看到，直接先 POST 调接口 `POST /api/auth/change-password`），填原密码 + 新密码。

### 🛡️ 公网部署（可选）

Node.js server-v2.js 零依赖，支持任意 Node 托管：

```bash
# 方式 A: 本地跑 + Cloudflare Tunnel
cloudflared tunnel --url http://localhost:3099
# 得到公网域名，把飞书回调地址改成这个域名 + /api/auth/feishu/callback

# 方式 B: 任意 Node 托管（Railway / Render / Fly.io）
# 只需把整个仓库推上去，入口命令 `node server-v2.js`
# 环境变量 PORT 会被自动识别
```

### 🔑 API 速查

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | /api/auth/login | 密码登录，返回 token |
| GET  | /api/auth/check | 查登录态 |
| POST | /api/auth/logout | 登出 |
| POST | /api/auth/change-password | 改密码 |
| GET  | /api/auth/feishu/login | 跳飞书授权页 |
| GET  | /api/auth/feishu/callback | 飞书 OAuth 回跳（自动处理） |
| GET  | /api/tools | 取工具列表 |
| POST | /api/tools | save / import |
| GET  | /api/versions | 版本列表 |
| POST | /api/versions | restore / create |
| GET  | /api/devices | 当前登录设备列表 |
| POST | /api/devices | kick / set-main |

### 📦 技术栈

- 后端：Node.js（原生 http/fs/crypto，零外部依赖）
- 前端：Vue 3 + Vuetify 3 + ECharts 5（Vite 构建）
- 存储：JSON 文件（data/*.json）
- 飞书：原生 OAuth 2.0（无需 SDK）
