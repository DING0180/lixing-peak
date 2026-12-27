@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0"
set "NODEJS=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not exist "%NODEJS%" set "NODEJS=%ProgramFiles%\nodejs\node.exe"
if not exist "%NODEJS%" set "NODEJS=node.exe"
"%NODEJS%" "%~dp0preview.cjs" --review
if errorlevel 1 pause
popd
endlocal
