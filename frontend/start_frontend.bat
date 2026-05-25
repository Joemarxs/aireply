@echo off
REM ─────────────────────────────────────────────────────────────
REM  start_frontend.bat  — sets up and runs the React frontend
REM ─────────────────────────────────────────────────────────────

cd /d "%~dp0"

echo.
echo  ╔══════════════════════════════════════╗
echo  ║      AI Email Reply — Frontend       ║
echo  ╚══════════════════════════════════════╝
echo.

REM ── 1. Node check ───────────────────────────────────────────
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] node not found. Install Node.js 18+ from https://nodejs.org
    pause & exit /b 1
)
echo [OK] Node found.

REM ── 2. .env check ───────────────────────────────────────────
if not exist ".env" (
    echo.
    echo [!] No .env found -- copying .env.example to .env
    copy .env.example .env >nul
    echo.
    echo  +------------------------------------------------------------+
    echo  ^|  VITE_API_BASE_URL defaults to http://127.0.0.1:8000      ^|
    echo  ^|  Edit frontend\.env if your backend runs elsewhere         ^|
    echo  +------------------------------------------------------------+
    echo.
)

REM ── 3. Install packages ─────────────────────────────────────
if not exist "node_modules\" (
    echo [*] Installing npm packages...
    npm install --silent
    echo [OK] Packages installed.
) else (
    echo [OK] node_modules present -- skipping install.
)

REM ── 4. Start dev server ─────────────────────────────────────
echo.
echo [*] Starting frontend on http://localhost:5173 ...
echo     (Press Ctrl+C to stop)
echo.
npm run dev
pause
