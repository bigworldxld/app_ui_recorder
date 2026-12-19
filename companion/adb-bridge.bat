@echo off
REM Windows wrapper for the adb Native Messaging host.
setlocal
"%SystemRoot%\System32\where.exe" python.exe >nul 2>nul
if errorlevel 1 exit /b 1
python.exe -u "%~dp0adb-bridge.py"
endlocal
