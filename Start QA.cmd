@echo off
cd /d "%~dp0"
if not exist "node_modules\next\dist\bin\next" (
  echo Installing project dependencies for the first run...
  call npm.cmd ci
  if errorlevel 1 (
    echo Dependency installation failed. Check your network and try again.
    pause
    exit /b 1
  )
)
echo Local enrollment lab - http://127.0.0.1:3210/enroll
call npm.cmd run qa
if errorlevel 1 pause
