#!/bin/sh
# Athanor lab — stay up until Robotics is functioning.
# Idempotent: exits 0 if :8080 already answers.
set -eu
PATH="/usr/local/bin:/usr/bin:/bin:${PATH:-}"
export PATH
ROOT="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG="${HOME}/Library/Logs/athanor_startup.log"
mkdir -p "${HOME}/Library/Logs"
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
echo "$(date '+%Y-%m-%d %H:%M:%S') starting Athanor lab" >>"$LOG"
npm run dev >>"$LOG" 2>&1 &
