#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  start_backend.sh
# ─────────────────────────────────────────────────────────────
set -e
cd "$(dirname "$0")"    # ALWAYS run from backend/ — fixes sys.path

echo ""
echo "╔══════════════════════════════════════╗"
echo "║      AI Email Reply — Backend        ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Python check ─────────────────────────────────────────────
if ! command -v python3 &>/dev/null; then
  echo "[ERROR] python3 not found. Install Python 3.10+ from https://www.python.org"
  exit 1
fi
echo "[✓] Python: $(python3 --version)"

# ── Virtual environment ──────────────────────────────────────
if [ ! -d "venv" ]; then
  echo "[*] Creating virtual environment..."
  python3 -m venv venv
fi
source venv/bin/activate
echo "[✓] Virtual environment: $(which python)"

# ── Install dependencies ─────────────────────────────────────
echo "[*] Installing / verifying dependencies..."
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt
echo "[✓] Dependencies ready"

# ── .env check ───────────────────────────────────────────────
if [ ! -f ".env" ]; then
  echo ""
  echo "[!] No .env file found — copying .env.example → .env"
  cp .env.example .env
  echo ""
  echo "  Open backend/.env and fill in:"
  echo "    EMAIL_ADDRESS=your@zohomail.com"
  echo "    EMAIL_PASSWORD=your_app_password"
  echo "    ANTHROPIC_API_KEY=sk-ant-..."
  echo ""
  read -rp "  Press ENTER when done (or Ctrl+C to abort)..."
fi

# ── Django system check ──────────────────────────────────────
echo ""
echo "[*] Running Django system check..."
python manage.py check --deploy 2>/dev/null || python manage.py check
echo ""

# ── Print registered URLs so you can verify ─────────────────
echo "[*] Registered API routes:"
python -c "
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE','ai_email_reply.settings')
django.setup()
from django.urls import get_resolver
r = get_resolver()
for p in r.url_patterns:
    try:
        for sp in p.url_patterns:
            print(f'   GET/POST  /{p.pattern}{sp.pattern}')
    except:
        print(f'   GET       /{p.pattern}')
"
echo ""

# ── Start server ─────────────────────────────────────────────
echo "[*] Starting Django on http://127.0.0.1:8000"
echo "[*] Test routing first: http://127.0.0.1:8000/api/health/"
echo "    (Press Ctrl+C to stop)"
echo ""
python manage.py runserver 127.0.0.1:8000
