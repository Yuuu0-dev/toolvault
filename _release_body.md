## 🎉 ToolVault v1.0.0 — 纯前端版

个人工具管理平台 — **一目了然你拥有的所有工具**

### 🔑 登录密码

```
tv-login-2024
```

> ⚠️ 数据存储在浏览器 localStorage 中，换浏览器或清缓存会丢失。

### ✨ 核心功能

| 功能 | 说明 |
|---|---|
| 🔒 登录保护 | 密码 + SHA256 哈希 |
| 🗂️ 六大分类 | 影音 / 硬件 / 软件 / 日常 / 开发 / AI |
| 🌳 三种视图 | 网格卡片 / 列表 / **思维导图**（ECharts Tree） |
| 📊 可视化面板 | 分类饼图 + 标签词云 |
| 📥 文件导入 | JSON / CSV 粘贴或上传，**自动智能分类** |
| 🕐 版本回溯 | 每次增删改自动快照，一键恢复到任意历史版本 |
| 📱 多端响应式 | 手机 / 平板 / 桌面自适应 |

### 🚀 快速使用（**零依赖**）

```bash
# 1. 下载后解压 ToolVault-v1.0.0-纯前端.zip
# 2. 双击 dist/index.html 即可！
#    （或用任意静态服务器 serve dist/ 目录）
```

推荐用 VS Code Live Server / Python http.server：
```bash
cd dist
python -m http.server 8080
# → http://localhost:8080
```

### 📦 技术栈（纯前端）

- Vue 3 + Vuetify 3 + ECharts 5
- localStorage + crypto.subtle.sha256
- Vite 构建（gzip 后 ~626 KB）
