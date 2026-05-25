@echo off
REM ─────────────────────────────────────────────────────────────
REM  start_backend.bat
REM ─────────────────────────────────────────────────────────────
cd /d "%~dp0"

echo.
echo  ╔══════════════════════════════════════╗
echo  ║      AI Email Reply — Backend        ║
echo  ╚══════════════════════════════════════╝
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] python not found. Install Python 3.10+ from https://www.python.org
    pause & exit /b 1
)
echo [OK] Python found.

if not exist "venv\" (
    echo [*] Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate.bat
echo [OK] Virtual environment active.

echo [*] Installing / verifying dependencies...
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt
echo [OK] Dependencies ready.

if not exist ".env" (
    echo.
    echo [!] No .env found -- copying .env.example to .env
    copy .env.example .env >nul
    echo.
    echo  Open backend\.env and fill in:
    echo    EMAIL_ADDRESS=your@zohomail.com
    echo    EMAIL_PASSWORD=your_app_password
    echo    ANTHROPIC_API_KEY=sk-ant-...
    echo.
    pause
)

echo [*] Running Django system check...
python manage.py check
echo.

echo [*] Registered API routes:
python -c "import os,django; os.environ.setdefault('DJANGO_SETTINGS_MODULE','ai_email_reply.settings'); django.setup(); from django.urls import get_resolver; r=get_resolver(); [print(f'   /{p.pattern}{sp.pattern}') for p in r.url_patterns for sp in (p.url_patterns if hasattr(p,'url_patterns') else [])] or [print(f'   /{p.pattern}') for p in r.url_patterns]"
echo.

echo [*] Starting Django on http://127.0.0.1:8000
echo [*] Test first: http://127.0.0.1:8000/api/health/
echo     (Press Ctrl+C to stop)
echo.
python manage.py runserver 127.0.0.1:8000
pause
