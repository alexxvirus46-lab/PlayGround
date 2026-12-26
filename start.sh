#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to worker metadata}"

# Install dependencies only for projects that declare them. This game is plain
# static HTML/CSS/JS and has no package manifest or runtime dependencies.
if [[ -f package.json ]]; then
  /usr/bin/time -p npm install --no-audit --no-fund
fi

# Build the deployable static tree from the checked-in source assets.
/usr/bin/time -p rm -rf "$PROJECT_DIR/dist"
/usr/bin/time -p mkdir -p "$PROJECT_DIR/dist"
/usr/bin/time -p cp -R "$PROJECT_DIR/public/." "$PROJECT_DIR/dist/"
/usr/bin/time -p test -s "$PROJECT_DIR/dist/index.html"

# Deployment metadata belongs to the worker, while the deployed files remain
# inside this project directory.
/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
/usr/bin/time -p env PROJECT_DIR="$PROJECT_DIR" OPENCODE_WEB_DIR="$OPENCODE_WEB_DIR" node --input-type=module -e '
  import { writeFileSync } from "node:fs";
  const project = process.env.PROJECT_DIR;
  const directory = `${project}/dist`;
  writeFileSync(`${process.env.OPENCODE_WEB_DIR}/deployment-output.json`, JSON.stringify({ project, directory }));
'

# Keep the static server in the foreground for the controller-owned tmux app-server.
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
