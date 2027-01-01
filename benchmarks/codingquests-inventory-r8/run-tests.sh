#!/bin/sh
set -eu
cd "$(dirname "$0")"
export XDG_CONFIG_HOME="$PWD/.isolated-xdg/config" XDG_CACHE_HOME="$PWD/.isolated-xdg/cache" XDG_DATA_HOME="$PWD/.isolated-xdg/data"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME" "$XDG_DATA_HOME"
node verify.mjs
godot --headless --path . --editor --import --quit > import.log 2>&1
godot --headless --path . --script verify.gd > native.log 2>&1
if grep -E 'ERROR:|SCRIPT ERROR|WARNING:' native.log import.log; then exit 1; fi
node cross-check.mjs
