# T2 — продолжение

PR #136, предыдущая голова 13ec1b57ea11dd6eeaa6f2c8733e125290365a7c.
База main: 3de826a99ca50ac30d8938db8756484c01c2d853. Из 199 SKILL.md актуальной main 140 не менялись относительно общего предка; 59 изменены или новые. В этом шаге восстановлен актуальный текст main и дословное правило T2 в следующих файлах:
- meta-assets/projects/real-ascii-converter/skills/meta-checkpoint-guard/SKILL.md
- meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/SKILL.md
- packages/animation-quality/skills/animation-layers-hybrid/SKILL.md
- packages/animation-quality/skills/cpu-execution-first/SKILL.md
- packages/animation-quality/skills/effekseer-combat/SKILL.md
- packages/animation-quality/skills/embree-cpu/SKILL.md

Следующий шаг: получить дерево актуальной main и общего предка PR #136; для всех оставшихся изменённых и новых SKILL.md восстановить актуальный текст main и добавить только полный абзац T2, если его нет. Затем создать объединённое дерево на базе main, с сохранением всех её файлов и ровно одного полного правила в каждом SKILL.md. Сохранить историю work как первого родителя и main как второго; проверить S1–S9, визуальный эталон, отсутствие лишних изменений; не сливать до проверок. Этот промежуточный коммит не является готовым PR. При финальной сборке убрать служебный NEXT.md из публикуемого diff.
