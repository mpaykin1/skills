#!/usr/bin/env python3
"""Build an idempotent text-only overlay for the BLOCKWILD Evolution plugin."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

PRIMITIVES = "# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)\n\nРешение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».\n\n## Правило\n\n1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.\n2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.\n3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.\n4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).\n5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.\n6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».\n7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills)."
SCREEN = "ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26)."
SKILLS = (
    "skills/blockwild-evolution/SKILL.md",
    "skills/meta-checkpoint-guard/SKILL.md",
    "skills/meta-live-html-standard/SKILL.md",
)
MANIFESTS = ("plugin.json", ".codex-plugin/plugin.json")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Extracted current plugin source")
    parser.add_argument("output", type=Path, help="Overlay ZIP")
    args = parser.parse_args()
    manifest = json.loads((args.source / "plugin.json").read_text(encoding="utf-8"))
    if manifest.get("name") != "blockwild-evolution":
        raise SystemExit("Wrong plugin identity")
    overlay = {p: (args.source / p).read_bytes() for p in MANIFESTS}
    for path in SKILLS:
        original = (args.source / path).read_bytes().decode("utf-8")
        updated = original
        for marker, block in (("ЗНАЧКИ, НЕ КВАДРАТИКИ", PRIMITIVES), ("ЗАКРЕПЛЁННЫЙ ЭКРАН", SCREEN)):
            if block in updated:
                continue
            if marker in updated:
                raise SystemExit(f"Existing noncanonical rule in {path}; resolve explicitly")
            updated += ("\n" if updated.endswith("\n") else "\n\n") + block + "\n"
        assert PRIMITIVES in updated and SCREEN in updated
        assert updated.startswith(original)
        if updated != original:
            overlay[path] = updated.encode("utf-8")
    with ZipFile(args.output, "w", compression=ZIP_DEFLATED) as z:
        for path, content in overlay.items():
            z.writestr(path, content)
    print("Overlay ready; publish with current-release guard, then re-read all three SKILL.md files.")

if __name__ == "__main__":
    main()
