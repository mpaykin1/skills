# META FINISH OPTIMIZER — точка входа Codex

Начать с [CODEX_START.md](CODEX_START.md). Затем открыть [CODEX_BLOCKERS.json](CODEX_BLOCKERS.json), [CODEX_INPUTS.json](CODEX_INPUTS.json), [PROGRESS.json](PROGRESS.json) и [рабочий вход скилла](skills/meta-finish-optimizer/START_HERE.md).

Последние проверенные исходники OPTIMIZER 1.5.4: ea5f95f7281efe5d76c5503a7afb499298777983. Публичная контрольная точка META FINISH 1.8.3: 385d69d8e51af82b2ef833da44f4b5c8918ac373 на lab/meta-finish-20261201. Приватная контрольная точка: /META ASSETS/meta-finish-optimizer/checkpoints/optimizer-v1.5.4-metadata/checkpoint.json. Не использовать прежний checkpoint 1.5.0 как актуальный.

GitHub содержит разрешённый код и маршруты; закрытые данные получать только в авторизованной среде. Начать с B01, не повторять уже проверенный PR121. Не менять main/meta6, задачи и расписания без штатной защиты.

Восстановленный приватный релиз META FINISH — 1.8.4. Карточка Optimizer проверена в полном приватном каталоге META ARTIFACTS 1.2.10. Состояние синхронизации с библиотекой и оставшиеся блокеры указаны в [PROGRESS.json](PROGRESS.json).

## GPT — план независимой подготовки v1.0

В live OPTIMIZER 1.5.5 встроен обязательный [план P00–P07](skills/meta-finish-optimizer/SKILL.md). Актуальные исходники плана: b0880da542333f90abeb92809b1a33e307530148. Приватный checkpoint: /META ASSETS/meta-finish-optimizer/checkpoints/optimizer-v1.5.5-parallel-plan/. Код и HTML остались на проверенной функциональной базе 1.5.4. Существующий раздел `parallel_preparation` в [PROGRESS.json](PROGRESS.json) — учёт плана, не второй TASKS.json. Этапы GPT P01–P02 завершены; P03 заблокирован отсутствием утверждённых исходных рига и клипов; не перехватывать работу Codex B01–B05 и не менять его результаты. Сохранённые выше результаты Codex не переписываются.

Восстановление: 56 исходных файлов из двух проверенных пакетов, оригинальный HTML воспроизводится побайтно. [Утилита восстановления](integrations/revision-recovery/restore_revision.py). Приватная контрольная точка и текущий статус — в разделе `parallel_preparation` файла PROGRESS.json. Игровой кандидат не принят; канонический реестр не изменён.
