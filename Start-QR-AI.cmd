@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "if (!$env:OPENAI_API_KEY) { $key = Read-Host 'Paste OpenAI API key for this session (hidden), or press Enter for offline mode' -AsSecureString; $env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', $key).Password.Trim() }; node studio.mjs --open"
if errorlevel 1 pause
