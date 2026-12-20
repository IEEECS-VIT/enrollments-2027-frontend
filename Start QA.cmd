@echo off
cd /d "%~dp0"
echo Local enrollment lab - http://127.0.0.1:3210/enroll
call npm.cmd run qa
if errorlevel 1 pause
