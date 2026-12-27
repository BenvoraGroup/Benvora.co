@echo off
cd /d "%~dp0"
node --env-file=.env.local --watch serve.mjs --launch
pause

