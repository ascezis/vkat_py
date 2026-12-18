@echo off
cd /d "%~dp0"
echo VKAT.py - Python trainer

if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    start "" http://localhost:8085
    "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -m http.server 8085
    exit /b
)

where py >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    start "" http://localhost:8085
    py -m http.server 8085
    exit /b
)

where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    start "" http://localhost:8085
    python -m http.server 8085
    exit /b
)

start "" index.html
