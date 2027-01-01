#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "[!] Node.js is not installed on this computer."
  echo "    Please install Node.js 22.5+ from https://nodejs.org and try again."
  echo ""
  exit 1
fi

node scripts/start.mjs "$@"
