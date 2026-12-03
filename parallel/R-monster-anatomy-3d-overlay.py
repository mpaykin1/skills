#!/usr/bin/env python3
"""Produce a text-only release overlay for monster-anatomy-3d, preserving assets."""
import argparse, json, pathlib, tarfile, zipfile
RULE = "# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)\n\nРешение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».\n\n## Правило\n\n1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.\n2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.\n3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.\n4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).\n5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.\n6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».\n7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills)."
FIXED = "ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26)."
SKILLS = (
    "skills/meta-checkpoint-guard/SKILL.md",
    "skills/meta-live-html-standard/SKILL.md",
    "skills/monster-anatomy-3d/SKILL.md",
)
MANIFESTS = (".codex-plugin/plugin.json", "plugin.json")
def main():
    p = argparse.ArgumentParser()
    p.add_argument("source", type=pathlib.Path)
    p.add_argument("output", type=pathlib.Path)
    a = p.parse_args()
    paths = SKILLS + MANIFESTS
    data = {}
    if zipfile.is_zipfile(a.source):
        with zipfile.ZipFile(a.source) as z:
            for path in paths:
                matches = [n for n in z.namelist() if n == path or n.endswith("/" + path)]
                if len(matches) != 1:
                    raise ValueError(f"Expected one exact source for {path}: {matches}")
                data[path] = z.read(matches[0]).decode("utf-8")
    else:
        with tarfile.open(a.source, "r:*") as t:
            for path in paths:
                matches = [m for m in t.getmembers() if m.isfile() and (m.name == path or m.name.endswith("/" + path))]
                if len(matches) != 1:
                    raise ValueError(f"Expected one exact source for {path}")
                data[path] = t.extractfile(matches[0]).read().decode("utf-8")
    for path in SKILLS:
        original = data[path]
        for block in (RULE, FIXED):
            if block in original:
                continue
            heading = block.splitlines()[0]
            if heading in original:
                raise ValueError(f"Partial preexisting rule: manually reconcile {path}")
            original = original.rstrip() + "\n\n" + block + "\n"
        assert original.count(RULE) == 1 and original.count(FIXED) == 1
        data[path] = original
    for path in MANIFESTS:
        manifest = json.loads(data[path])
        if manifest.get("name") != "monster-anatomy-3d" or manifest.get("version") != "2.1.6":
            raise ValueError(f"Stale or wrong plugin manifest: {path}")
        manifest["version"] = "2.1.7"
        data[path] = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    with zipfile.ZipFile(a.output, "x", compression=zipfile.ZIP_DEFLATED) as z:
        for path in paths:
            z.writestr(path, data[path])
if __name__ == "__main__":
    main()
