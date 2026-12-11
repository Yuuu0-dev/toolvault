@echo off
chcp 65001 >nul
title ToolVault Server
echo ============================================================
echo   ToolVault · 个人工具宝库
echo   密码: tv-login-2024   (登录后可改)
echo   飞书登录: 在飞书开放平台创建自建应用后配置 data/config.json
echo ============================================================
echo.

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo ❌ 未检测到 Node.js，请先安装 https://nodejs.org (v18+)
  pause
  exit /b 1
)

echo ▶ 启动服务器...
echo ▶ 地址: http://localhost:3099
echo.
node server-v2.js
