@echo off
setlocal
set "shell=pwsh.exe"
if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\powershell\pwsh.exe" set "shell=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\powershell\pwsh.exe"
"%shell%" -NoProfile -File "%~dp0dev.ps1" start
if errorlevel 1 goto failed
rem The site still opens when the sample shops are not complete.
"%shell%" -NoProfile -File "%~dp0dev.ps1" catalog
"%shell%" -NoProfile -File "%~dp0dev.ps1" open
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check frontend\README.md and Docker Desktop.
pause
exit /b 1
