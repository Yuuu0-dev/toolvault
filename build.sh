#!/bin/sh
# ToolVault FunctionWeb build script
# 零依赖 Node.js 后端 + 预构建的 Vite 前端
set -eu

mkdir -p dist

# 1) 前端产物已在 public/ 中 (vite build 预产物)
cp -R public/* dist/ 2>/dev/null || true

# 2) 后端入口 (server-v2.js 零 npm 依赖)
cp server-v2.js dist/
cp start.sh dist/

# 3) 运行时数据目录 (合约: 写到 $TMPDIR)
mkdir -p dist/data

chmod 755 dist/start.sh
echo "BUILD_OK: $(ls dist/ | wc -l) entries in dist/"
