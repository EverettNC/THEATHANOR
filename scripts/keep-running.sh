#!/bin/bash
# The Athanor — keep Castor, Pollux, Chiron and OpenSmell running.
# Racks up a test run into .testledger/runs.jsonl on every interval.
# Append only. Stop with: kill $(cat .testledger/keep-running.pid)
# The Christman AI Project — Luma Cognify AI.

cd "$(dirname "$0")/.." || exit 1
INTERVAL="${ATHANOR_TEST_INTERVAL:-300}"
mkdir -p .testledger
echo $$ > .testledger/keep-running.pid

echo "[$(date -u +%FT%TZ)] keep-running up — interval ${INTERVAL}s" >> .testledger/keep-running.log

while true; do
  node scripts/test-ledger.mjs >> .testledger/keep-running.log 2>&1
  sleep "$INTERVAL"
done
