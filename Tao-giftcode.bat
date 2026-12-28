@echo off
chcp 65001 >nul
title Tao giftcode
cd /d "%~dp0"
node quan-ly\may-chu.mjs
if errorlevel 1 pause
