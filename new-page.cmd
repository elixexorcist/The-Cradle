@echo off
cd /d "%~dp0tools\page-creator"
if not exist node_modules (
  echo Installing dependencies...
  call npm install
)
npm run start
