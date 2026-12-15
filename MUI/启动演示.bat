@echo off
chcp 65001 >nul
title MUI 示例浏览器
cd /d "%~dp0"
echo.
echo   正在启动 MUI 示例浏览器...
echo.
node serve.js
if errorlevel 1 (
  echo.
  echo   [启动失败] 请确认已安装 Node.js，命令行执行 node -v 可验证。
  echo.
  echo   如果确实没有 Node.js，也可以直接执行下面两行：
  echo     cd /d "%~dp0..\.."
  echo     python -m http.server 8099
  echo   然后浏览器打开 http://127.0.0.1:8099/examples/showcase/index.html
  echo.
  pause
)
