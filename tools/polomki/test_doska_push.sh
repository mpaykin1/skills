#!/usr/bin/env bash
# Два робота пишут доску одновременно и меняют одну и ту же строку: второй обязан не упасть и не стереть чужое.
set -euo pipefail
S="$(cd "$(dirname "$0")" && pwd)/doska_push.sh"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; cd "$T"
export HOME="$T" GIT_CONFIG_NOSYSTEM=1
G=(git -c user.name=t -c user.email=t@t)
git init -q --bare -b main o.git; git clone -q o.git a 2>/dev/null; cd a; git checkout -q -b main; mkdir tools
echo 'import pathlib; pathlib.Path("catalog.json").write_text(pathlib.Path("src").read_text())' > tools/fix_catalog.py
echo 'import pathlib; [pathlib.Path("tools/"+f).write_text("x "+pathlib.Path("src").read_text()) for f in ("DOSKA.md","doska.json")]' > tools/make_board.py
echo 0 > src; python3 tools/fix_catalog.py; python3 tools/make_board.py; git add .; "${G[@]}" commit -qm 0; git push -q origin main; cd ..
git clone -q o.git b
(cd a; echo 1 > src; python3 tools/fix_catalog.py; git add .; "${G[@]}" commit -qm other; git push -q origin main)
(cd b; echo 9 > catalog.json; bash "$S")
git clone -q o.git c; [ "$(cat c/catalog.json)" = 1 ] && [ "$(cat c/tools/DOSKA.md)" = "x 1" ] && [ "$(cat c/src)" = 1 ]
echo "DOSKA PUSH: PASS"
