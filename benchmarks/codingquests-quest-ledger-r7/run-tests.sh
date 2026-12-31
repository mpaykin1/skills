#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node verify.mjs
export XDG_CACHE_HOME="$(mktemp -d)" XDG_DATA_HOME="$(mktemp -d)" XDG_CONFIG_HOME="$(mktemp -d)"
godot --headless --editor --path . --import > import.log 2>&1
godot --headless --path . --script verify.gd > native.log 2>&1
cat native.log
if grep -E 'SCRIPT ERROR|ERROR:|WARNING:' native.log; then exit 1; fi
node cross-check.mjs
