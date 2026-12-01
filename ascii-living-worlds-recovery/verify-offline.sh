#!/bin/sh
set -eu
cd "$(dirname "$0")"
root="$PWD"

sha256sum -c SHA256SUMS
npm ci --offline --cache "$root/npm-cache" --ignore-scripts --no-audit --no-fund
node smoke.mjs
test "$(node_modules/.bin/gltf-transform --version)" = 4.2.1

work=$(mktemp -d "$root/.verify.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/upstream" "$work/ktx" "$work/libresprite"
tar -xzf downloads/sprite-stacking-9cdad390.tar.gz -C "$work/upstream"
python3.12 -m venv "$work/venv"
"$work/venv/bin/python" -m pip install --no-index --find-links wheels -r requirements.txt
"$work/venv/bin/python" "$work/upstream/sprite-stacking/tests/check.py"

dpkg-deb -x downloads/KTX-Software-4.4.2-Linux-x86_64.deb "$work/ktx"
appimage="$work/libresprite/LibreSprite.AppImage"
cp downloads/libresprite-v1.3-linux-x86_64.AppImage "$appimage"
chmod +x "$appimage"
(
    cd "$work/libresprite"
    "$appimage" --appimage-extract >/dev/null
)
export XDG_CONFIG_HOME="$work/config"
export XDG_DATA_HOME="$work/data"
export XDG_RUNTIME_DIR="$work/runtime"
mkdir -m 700 "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_RUNTIME_DIR"
export SDL_VIDEODRIVER=dummy
libresprite="$work/libresprite/squashfs-root/AppRun"
test "$("$libresprite" --version)" = 'LibreSprite 1.3'
node --input-type=module -e 'import sharp from "sharp"; await sharp({ create: { width: 8, height: 8, channels: 3, background: "#07a" } }).png().toFile(process.argv[1]);' "$work/input.png"
"$libresprite" -b "$work/input.png" --save-as "$work/export.png"
export LD_LIBRARY_PATH="$work/ktx/usr/lib"
ktx_bin="$work/ktx/usr/bin"
test "$("$ktx_bin/ktx" --version)" = 'ktx version: v4.4.2'
"$ktx_bin/toktx" --t2 "$work/export.ktx2" "$work/export.png"
"$ktx_bin/ktx" validate "$work/export.ktx2"
printf '%s\n' 'OK: upstream Sprite Stacking tests and LibreSprite -> PNG -> uncompressed KTX2.'
