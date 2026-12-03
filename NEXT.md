# R-music-skill — NEXT

- Claim obtained: https://github.com/mpaykin1/skills/tree/claim/real-ascii/R-music-skill
- Current ChatGPT plugin: music-skill 0.31.6, ID plugins_6b058b08f9708191a2b861a8905aa075, release pluginrel_6b10dbe43c6481918f4b9f5c18ed463e. Read all five SKILL.md: neither exact rule is present. Canonical rule SHA 0fecca0c8d4b793c6944f26afc9832035b7aefff; parallel prompt SHA 7f86bb8642181dbc3de06c73dc84792a3b6ced4b.
- Prepared exact, idempotent overlay generator below; no private plugin source copied into GitHub. Archive download failed (DNS / download service). No plugin update or done claim yet.

## Next
1. Re-read plugin metadata and all five SKILL.md; if still version 0.31.6, obtain and download only this plugin archive. Save the Python block below as append_rules.py. Run `python append_rules.py current.tar.gz music-overlay.zip`. If the version changed, inspect the five current instructions and update the version guard deliberately; never overwrite concurrent changes.
2. Call update_plugin with music-overlay.zip and the current release ID. Omitted files are preserved. Re-read five SKILL.md and verify both exact blocks appear once in each. Only then create done/real-ascii/R-music-skill from a confirmation commit. No PR needed. Do not touch main, accepted games or other claim branches.

## Overlay generator

```python
import json, pathlib, tarfile, zipfile, sys
paths = ["skills/music/SKILL.md","skills/meta-checkpoint-guard/SKILL.md","skills/meta-live-html-standard/SKILL.md","skills/music-audacity-bridge/SKILL.md","skills/music-musescore-bridge/SKILL.md"]
rule = "# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)\n\nРешение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».\n\n## Правило\n\n1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.\n2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.\n3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.\n4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).\n5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.\n6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».\n7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills)."
lock = "ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26)."
with tarfile.open(sys.argv[1], "r:*") as src, zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED) as dst:
    members = {m.name.removeprefix("./"): m for m in src.getmembers() if m.isfile()}
    # The archive may have one enclosing directory.
    root = next((k[:-len("plugin.json")] for k in members if k.endswith("plugin.json") and not k.endswith(".codex-plugin/plugin.json")), None)
    assert root is not None
    for path in ["plugin.json", ".codex-plugin/plugin.json"]:
        data = json.loads(src.extractfile(members[root + path]).read())
        assert data["version"] == "0.31.6", "Re-read current plugin release before retry"
        data["version"] = "0.31.7"
        dst.writestr(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    for path in paths:
        data = src.extractfile(members[root + path]).read().decode("utf-8")
        for block in (rule, lock):
            if block not in data:
                data = data.rstrip() + "\n\n" + block + "\n"
            assert data.count(block) == 1
        dst.writestr(path, data)
```
