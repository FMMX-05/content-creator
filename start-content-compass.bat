@echo off
title Content Compass (port 8086)
cd /d "D:\fmmx_2026\content-compass"
if not exist node_modules (
  echo Installing packages, please wait...
  call npm install
)
npm run dev -- --port 8086 --strictPort --host
