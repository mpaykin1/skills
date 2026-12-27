#!/bin/sh
set -eu
# Install exact pinned open-source runtime and esbuild using local npm/cache; no paid service.
# Source lock provides Three.js integrity. Playwright and Chromium path for tests are separate.
npm ci --prefix source --ignore-scripts
mkdir -p node_modules
if [ ! -e node_modules/three ]; then ln -s ../source/node_modules/three node_modules/three; fi
# Use installed esbuild 0.25.12 (or explicit npx -p esbuild@0.25.12 esbuild)
ESBUILD=${ESBUILD:-esbuild}
"$ESBUILD" capture.mjs --bundle --minify --format=iife --outfile=capture.bundle.js
"$ESBUILD" runtime.mjs --bundle --format=iife --outfile=reference.bundle.js
"$ESBUILD" runtime.mjs --bundle --minify --format=iife --outfile=runtime.bundle.js
python build.py
