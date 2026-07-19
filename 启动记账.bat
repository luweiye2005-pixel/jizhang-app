@echo off
chcp 65001 >nul
title 记账
REM 清除可能导致 Electron 运行异常的环境变量
set ELECTRON_RUN_AS_NODE=
echo 正在启动记账应用...
start "" "%~dp0dist\jizhang-app-1.0.0.exe"
