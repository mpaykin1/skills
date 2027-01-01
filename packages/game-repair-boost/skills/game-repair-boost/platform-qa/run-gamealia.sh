#!/usr/bin/env bash
set -euo pipefail
# Official installation: https://gamealia.app/docs/cli . Use user-installed CLI, not a clone.
[[ $# -eq 1 ]] || { echo 'Usage: run-gamealia.sh GAME_DIRECTORY' >&2; exit 2; }
if [[ -n "${GAMEALIA_MCP_FILE:-}" ]]; then
  exec node "$GAMEALIA_MCP_FILE" test "$1" --no-build --json
else
  exec gamealia test "$1" --no-build --json
fi
