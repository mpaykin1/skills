#!/usr/bin/env bash
# Скачивает модели для скилла golosa в ../models (бесплатно, с GitHub-релизов sherpa-onnx, Apache-2.0).
#   scripts/get_models.sh            — голоса для продажи: denis, dmitri (датасеты CC0), ~130 МБ
#   scripts/get_models.sh --test     — ещё irina (лицензия датасета не указана — только пробы)
#   scripts/get_models.sh --nc       — ещё ruslan (CC BY-NC-SA — только некоммерческое)
#   scripts/get_models.sh --check    — ещё модель распознавания речи для бота check.py, ~110 МБ
# Python: pip install "setuptools<81" piper-tts pyworld sherpa-onnx soundfile numpy ; нужен ffmpeg (libopus, libmp3lame).
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)/models"
mkdir -p "$DIR"
REL=https://github.com/k2-fsa/sherpa-onnx/releases/download
VOICES="denis dmitri"; ASR=0
for a in "$@"; do
  case "$a" in
    --test) VOICES="$VOICES irina" ;;
    --nc) VOICES="$VOICES ruslan" ;;
    --check) ASR=1 ;;
  esac
done
get() { # $1 url  $2 folder name
  if [ -d "$DIR/$2" ]; then echo "есть: $2"; return; fi
  echo "качаю: $2"
  curl -fsSL --retry 3 "$1" -o "$DIR/$2.tar.bz2"
  tar -xjf "$DIR/$2.tar.bz2" -C "$DIR" && rm -f "$DIR/$2.tar.bz2"
}
for v in $VOICES; do get "$REL/tts-models/vits-piper-ru_RU-$v-medium.tar.bz2" "vits-piper-ru_RU-$v-medium"; done
[ "$ASR" = 1 ] && get "$REL/asr-models/sherpa-onnx-small-zipformer-ru-2024-09-18.tar.bz2" sherpa-onnx-small-zipformer-ru-2024-09-18
echo "готово: $DIR"
