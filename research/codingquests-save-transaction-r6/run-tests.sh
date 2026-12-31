#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
D="$(mktemp -d "$PWD/.cq-save-verify.XXXXXX")"
mkdir -p "$D/data" "$D/cache"
XDG_DATA_HOME="$D/data" XDG_CACHE_HOME="$D/cache" godot --headless --path "$PWD" --script res://test-native.gd
TEST_DATA_ROOT="$D/data" node test-js.mjs
XDG_DATA_HOME="$D/data" XDG_CACHE_HOME="$D/cache" godot --headless --path "$PWD" --script res://test-cross-native.gd
