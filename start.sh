#!/usr/bin/env bash
# ============================================================
#  DeckGen one-click launcher (macOS / Linux)
#  Usage:  ./start.sh        # dev server (instant)
#          ./start.sh prod   # production build + start
#  First launch installs deps and creates .env.local (offline mode).
# ============================================================
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[DeckGen] Node.js 18+ is required. Install it from https://nodejs.org"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "[DeckGen] Installing dependencies (first run, may take a minute)..."
  npm install
fi

if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "[DeckGen] Created .env.local - running in OFFLINE mode."
  echo "[DeckGen] Add an API key in .env.local to enable real AI generation."
fi

URL="http://localhost:3000"
# Open the browser shortly after the server starts (best-effort, backgrounded).
(
  sleep 6
  if command -v open >/dev/null 2>&1; then open "$URL"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
  fi
) >/dev/null 2>&1 &

if [ "$1" = "prod" ]; then
  echo "[DeckGen] Building for production..."
  npm run build
  echo "[DeckGen] Starting at $URL  (Ctrl+C to stop)"
  npm run start
else
  echo "[DeckGen] Starting dev server at $URL  (Ctrl+C to stop)"
  npm run dev
fi
