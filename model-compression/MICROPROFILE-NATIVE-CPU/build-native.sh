#!/bin/sh
set -eu
# Run from clean route directory after explicit pinned-source acquisition.
# The upstream offline dump function requires the webserver implementation,
# but auto-start is disabled and child execution additionally blocks sockets.
UPSTREAM=${1:-upstream}
OUT=${2:-build}
python3 fetch-pinned.py "$UPSTREAM" --verify-only
mkdir -p "$OUT"
FLAGS='-std=c++17 -O3 -DNDEBUG -DMICROPROFILE_USE_CONFIG=0 -DMICROPROFILE_WEBSERVER=1 -DMICROPROFILE_WEBSERVER_AUTO_START=0 -DMICROPROFILE_GPU_TIMERS=0 -DMICROPROFILE_DYNAMIC_INSTRUMENT=0 -DMICROPROFILE_CONTEXT_SWITCH_TRACE=0 -DMICROPROFILE_FRAME_EXTRA_DATA=1'
g++ $FLAGS -I"$UPSTREAM" -DMICROPROFILE_ENABLED=0 transport_profile.cc -o "$OUT/profile-off" -lz -lcrypto -pthread
g++ $FLAGS -I"$UPSTREAM" -DMICROPROFILE_ENABLED=1 transport_profile.cc "$UPSTREAM/microprofile.cpp" -o "$OUT/profile-on" -lz -lcrypto -pthread -ldl
