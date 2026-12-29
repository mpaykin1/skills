#!/usr/bin/env bash
# Выкладывает пересчитанную доску в main. Если main успела уйти вперёд — берёт свежую main и считает заново:
# склеивать (rebase) два посчитанных файла нельзя, они почти всегда сталкиваются. Проверка: test_doska_push.sh
set -euo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898283+github-actions[bot]@users.noreply.github.com"
for i in 1 2 3 4 5; do
  git add catalog.json tools/DOSKA.md tools/doska.json
  if git diff --cached --quiet -I '^# Доска задач' -I '"updated":'; then echo "Без изменений (только время)."; exit 0; fi
  git commit -q -m "Доска задач и каталог обновлены"
  if git push -q origin HEAD:main; then exit 0; fi
  echo "main ушла вперёд, считаю заново ($i)"
  git fetch -q origin main
  git reset -q --hard origin/main
  python3 tools/fix_catalog.py
  python3 tools/make_board.py
done
exit 1
