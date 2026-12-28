#!/bin/sh
# Source-only offline CPU route. Upstream may be fetched separately if authorized.
set -eu
src="$(cd "$1" && pwd)"
here="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
out=/tmp/meta-recast-a02
[ "$(git -C "$src" rev-parse HEAD)" = 6dc1667f580357e8a2154c28b7867bea7e8ad3a7 ]
[ "$(git -C "$src" rev-parse 'HEAD^{tree}')" = d6cec358e2fb658cd62ff1cb4a6640323f47c481 ]
[ "$(git -C "$src" hash-object License.txt)" = c259ddf6cd36f4745ca71bff1092d3c9d2af900d ]
[ -z "$(git -C "$src" status --porcelain)" ]
mkdir -p "$out"
[ -s "$out/a02-tris.f32le" ] && [ -s "$out/nav-records.txt" ]
c++ -O2 -std=c++17 -Wall -Wextra -I"$src/Recast/Include" -I"$src/Detour/Include" "$here/nav-benchmark.cpp" "$src"/Recast/Source/*.cpp "$src"/Detour/Source/*.cpp -o "$out/nav-benchmark"
"$out/nav-benchmark" hall > "$out/hall.json"
"$out/nav-benchmark" corridor > "$out/corridor.json"
(cd "$out" && sha256sum hall.nav corridor.nav > nav-repeat.sha256)
"$out/nav-benchmark" hall > "$out/hall-repeat.json"
"$out/nav-benchmark" corridor > "$out/corridor-repeat.json"
(cd "$out" && sha256sum -c nav-repeat.sha256)
