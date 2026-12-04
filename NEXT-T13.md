# T13 — бот Real ASCII: NEXT (каждый шаг ≤5 минут, один шаг за запуск)

Сделано:
- 4532d20, 21c0f6d — workflow real-ascii-daily.yml + daily-adapters.mjs, сборка и проверки зелёные (Codex/ChatGPT).
- (Claude, 03.12) job publish переписан: публикует коммитом в ветку gh-pages в папку real-ascii-auto/<игра>/, без переключения Pages и без deploy-pages. Условие vars.REAL_ASCII_PAGES_ACTIONS убрано.

Следующие шаги — бери ПЕРВЫЙ невыполненный, сделай, отметь [x] и коммить этот файл:
- [x] Ш1. Проверен исходный head 6d86acad437ffcb70aef3b7850bdc804ee35257c: https://github.com/mpaykin1/skills/actions/runs/47052994684 — build success, publish skipped (push). PR #131 (work/real-ascii/T13 → lab/real-ascii-converter-v010).
- [x] Ш1а. Push head `7d0de1522758fd496c92682ae64825ec61bac58e`: [run 47077222167](https://github.com/mpaykin1/skills/actions/runs/47077222167) completed success; build: byte parity, visual/gameplay/map/primitive gates and adapter discovery all success; publish skipped (push), so Pages API and live URL remain unverified until Ш5–Ш6. PR #131 open, mergeable. Следующий шаг Ш2: squash PR #131 в lab, после проверки неизменности кода и актуальных checks; checkpoint-only NEXT-T13.md не входит в push paths workflow.
- [x] Ш2. PR #131 squash-merged в lab/real-ascii-converter-v010: [`dad04bfa2f2af252ec5ee675fea1abd6ea30f0ac`](https://github.com/mpaykin1/skills/commit/dad04bfa2f2af252ec5ee675fea1abd6ea30f0ac). Проверен зелёный build 47077222167; после него менялся только NEXT-T13.md, base не отставал. Claim обновлён атомарно по expected SHA (удаление refs недоступно). Следующий шаг Ш3: проверить запуск после merge в lab и подготовить workflow-only PR в main. Публикация ещё не подтверждена.
- [ ] Ш3. Создай PR в main, содержащий ТОЛЬКО файл .github/workflows/real-ascii-daily.yml из lab (через мой скилл публикации скиллов; проверки main должны остаться зелёными). Запиши номер PR.
- [ ] Ш4. Дождись проверок PR из Ш3 и влей его в main. Запиши SHA.
- [ ] Ш5. Запусти бота вручную: Actions → «Real ASCII daily gated rebuild» → Run workflow (ветка main). Запиши ссылку на запуск.
- [ ] Ш6. Прочитай результат запуска из Ш5. Зелёный — открой https://mpaykin1.github.io/skills/real-ascii-auto/island/ (через 1–2 минуты после запуска), сделай скриншот, запиши. Красный — запиши причину и сделай исправление следующим шагом.
- [ ] Ш7. Создай ветку done/real-ascii/T13. Отчёт владельцу: ссылка на запуск бота и на страницу.
