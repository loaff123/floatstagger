#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
node tests/core.mjs >dist/core.json
cat dist/core.json
python3 -B tests/reference.py >dist/oracle.json
cat dist/oracle.json
node tests/history.mjs >dist/history.json
cat dist/history.json
node cli.mjs --example >dist/example.json
node cli.mjs dist/example.json >dist/result.json
node cli.mjs --verify dist/result.json
node cli.mjs --svg dist/example.json >dist/chart.svg
if [ "${BENCH:-0}" = 1 ]; then
  node tests/bench.mjs >dist/bench.json
  node -e 'const {summary,peakMiB,cuff,stress}=require("./dist/bench.json");console.log({summary,peakMiB,cuff,stress})'
fi
if [ "${BROWSER:-0}" = 1 ]; then
  node tests/browser.mjs >dist/browser.txt
  cat dist/browser.txt
fi
