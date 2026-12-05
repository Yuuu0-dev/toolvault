# ToolVault · 工具宝库

> 个人工具管理平台 — 多端响应式 + 知识图谱 + 思维导图 + 版本回溯

**GitHub Projects**: https://github.com/users/Yuuu0-dev/projects  
**最新 Release**: 见本仓库 Releases 页

---

## 产品定位

一个让你**一目了然自己拥有哪些工具**的网站：
- 📱 **多端响应式** — 手机 / 平板 / 桌面都能看
- 🔒 **登录保护 + 防爬** — 登录密码 + Bot UA 识别 + CSP
- 🗂️ **六大分类** — 影音 / 硬件 / 软件 / 日常 / 开发 / AI
- 🧠 **三种视图** — 网格卡片 / 列表 / 思维导图（ECharts Tree）
- 📊 **可视化面板** — 分类饼图 + 标签词云
- 📥 **文件导入自动分类** — JSON / CSV 粘贴或上传
- 🕐 **版本历史 + 回溯** — 每次增删改自动快照，一键恢复
- 🌳 **Obsidian 风格** — 深色玻璃拟态 + 知识图谱感

---

## 快速开始

### 开发

```bash
npm install
npm run dev       # http://localhost:5173
```

### 生产构建 + 本地运行

```bash
npm run build      # 输出到 dist/
npm start          # 启动 Node.js 服务器，默认 http://localhost:3001
```

### 环境变量

生产部署前在 `data/_cfg.js` 配置：

```js
export default {
  LOGIN_PASSWORD: '你的访问密码',
  ADMIN_TOKEN: '管理员 Token',
  SESSION_SECRET: '会话签名密钥'
};
```

---

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + Vuetify 3 + ECharts 5 |
| 后端 | Node.js 原生 HTTP（零依赖） |
| 存储 | 文件系统 JSON（可扩展 Upstash Redis） |
| 安全 | CSP + Bot UA + 限流 + 会话 Token + 常量时间比较 |
| 部署 | FunctionWeb / 任意 Node 运行时 |

---

## 目录结构

```
toolvault/
├── api/            # 后端 API handlers
│   ├── auth.js     # 登录 / 登出
│   ├── tools.js    # 工具 CRUD + 导入
│   └── versions.js # 版本快照 + 回溯
├── lib/            # 核心库
│   ├── security.js # 安全中间件
│   ├── session.js  # 会话管理
│   ├── rateLimit.js# 限流
│   ├── storage.js  # 存储 + 快照
│   └── secrets.js  # 配置加载
├── src/            # Vue 前端
│   ├── views/      # 登录 + 主界面
│   └── components/ # 卡片 / 对话框
├── data/           # 运行时数据（JSON，自动生成）
├── server.js       # 生产服务器入口
└── vite.config.js
```

---

## 版本历史

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0.0 | 2026-12-05 | 首个可用版本：登录鉴权、六分类、三种视图、思维导图、ECharts 图表、JSON/CSV 导入自动分类、版本快照回溯 |

---

## 双路同步

每次发布新版本，自动推送：
1. **GitHub Release** — 源码 + `release.zip` 构建产物
2. **飞书知识库** — 项目档案 + 更新记录

---

## 许可证

MIT © Yuuu0-dev
