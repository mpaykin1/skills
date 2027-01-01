#!/bin/sh
set -eu
export XDG_DATA_HOME="$PWD/.verify-xdg/data" XDG_CONFIG_HOME="$PWD/.verify-xdg/config" XDG_CACHE_HOME="$PWD/.verify-xdg/cache"
mkdir -p "$XDG_DATA_HOME" "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"
godot --headless --editor --path . --import > import.log 2>&1
godot --headless --path . -s source_probe.gd > source.log 2>&1
godot --headless --path . -s test.gd > native.log 2>&1
node test.mjs > js.log
python3 cross-check.py
