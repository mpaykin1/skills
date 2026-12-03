# T13 — бот Real ASCII: NEXT (каждый шаг ≤5 минут, один шаг за запуск)

Сделано:
- 4532d20, 21c0f6d — workflow real-ascii-daily.yml + daily-adapters.mjs, сборка и проверки зелёные (Codex/ChatGPT).
- (Claude, 03.12) job publish переписан: публикует коммитом в ветку gh-pages в папку real-ascii-auto/<игра>/, без переключения Pages и без deploy-pages. Условие vars.REAL_ASCII_PAGES_ACTIONS убрано.

Следующие шаги — бери ПЕРВЫЙ невыполненный, сделай, отметь [x] и коммить этот файл:
- [x] Ш1. Проверен исходный head 6d86acad437ffcb70aef3b7850bdc804ee35257c: https://github.com/mpaykin1/skills/actions/runs/47052994684 — build success, publish skipped (push). PR #131 (work/real-ascii/T13 → lab/real-ascii-converter-v010).
- [ ] Ш1а. Проверить новый запуск push после исправления Pages: job publish теперь явно запрашивает POST /pages/builds с pages:write, поскольку push штатным GITHUB_TOKEN сам не запускает Pages (https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Фактический API-вызов и появление страницы проверяются в Ш5–Ш6; до этого публикация не подтверждена. Если API откажет, не менять источник Pages, исследовать разрешённый вариант. Только после зелёного нового build переходить к Ш2.
- [ ] Ш2. Влей PR #131 в lab/real-ascii-converter-v010 (squash). Запиши SHA.
- [ ] Ш3. Создай PR в main, содержащий ТОЛЬКО файл .github/workflows/real-ascii-daily.yml из lab (через мой скилл публикации скиллов; проверки main должны остаться зелёными). Запиши номер PR.
- [ ] Ш4. Дождись проверок PR из Ш3 и влей его в main. Запиши SHA.
- [ ] Ш5. Запусти бота вручную: Actions → «Real ASCII daily gated rebuild» → Run workflow (ветка main). Запиши ссылку на запуск.
- [ ] Ш6. Прочитай результат запуска из Ш5. Зелёный — открой https://mpaykin1.github.io/skills/real-ascii-auto/island/ (через 1–2 минуты после запуска), сделай скриншот, запиши. Красный — запиши причину и сделай исправление следующим шагом.
- [ ] Ш7. Создай ветку done/real-ascii/T13. Отчёт владельцу: ссылка на запуск бота и на страницу.
