#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  start_frontend.sh  — sets up and runs the React frontend
# ─────────────────────────────────────────────────────────────
set -e

cd "$(dirname "$0")"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║      AI Email Reply — Frontend       ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── 1. Node check ────────────────────────────────────────────
if ! command -v node &>/dev/null; then
  echo "[ERROR] node not found. Install Node.js 18+ from https://nodejs.org"
  exit 1
fi
echo "[✓] Node: $(node --version)"

if ! command -v npm &>/dev/null; then
  echo "[ERROR] npm not found. Reinstall Node.js."
  exit 1
fi
echo "[✓] npm:  $(npm --version)"

# ── 2. .env check ────────────────────────────────────────────
if [ ! -f ".env" ]; then
  echo ""
  echo "[!] No .env file found — copying .env.example → .env"
  cp .env.example .env
  echo ""
  echo "  ┌──────────────────────────────────────────────────────────┐"
  echo "  │  VITE_API_BASE_URL is set to http://127.0.0.1:8000       │"
  echo "  │  Change it in frontend/.env if your backend is elsewhere  │"
  echo "  └──────────────────────────────────────────────────────────┘"
  echo ""
fi

# ── 3. Install packages ───────────────────────────────────────
if [ ! -d "node_modules" ]; then
  echo "[*] Installing npm packages..."
  npm install --silent
  echo "[✓] Packages installed"
else
  echo "[✓] node_modules already present — skipping install"
fi

# ── 4. Start dev server ───────────────────────────────────────
echo ""
echo "[*] Starting frontend on http://localhost:5173 ..."
echo "    (Press Ctrl+C to stop)"
echo ""
npm run dev
