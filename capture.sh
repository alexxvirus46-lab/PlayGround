#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
RUNTIME_DIR="${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p test -r "$RUNTIME_DIR/scripts/default-capture.mjs"

# The runtime capture opens CAPTURE_URL in its own Playwright browser, waits for
# the app's start screen, captures desktop/mobile, then closes that browser.
# Strict mode makes page/render JavaScript errors a script defect (exit 1);
# the runtime maps temporary browser/navigation failures to exit 75.
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#startBtn}"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"

/usr/bin/time -p test -s "$CAPTURE_DIR/final-desktop.png"
/usr/bin/time -p test -s "$CAPTURE_DIR/final-mobile.png"
