#!/usr/bin/env python3
"""Build a five-file Grange 0.1.20 overlay from the exact observed 0.1.19 archive."""
import argparse, hashlib, json, re, tarfile, zipfile
from pathlib import Path
BEFORE = {
  "skills/grange/SKILL.md": "adf686f0c0ed846b7bb3b0c1b047b3e2e35b281ba645c4f5a920b13f834a9a77",
  "skills/meta-checkpoint-guard/SKILL.md": "ae9be827670c6e7d5a64c7dc8c64fcc75e81eaf2013874bf4783daefac05fb9c",
  "skills/meta-live-html-standard/SKILL.md": "77d0aa7c96c53271845b08df2ce2e870c77cb2d2097650371be6b54745d672ff",
  ".codex-plugin/plugin.json": "84135372b6c277bdcbed910494aaa3316fc84abc7a073bcdfc535ffd615b64f1",
  "plugin.json": "903b78ced5209fd54d1ee02c9d378a71a84d7aed3603bdec805d52448a85994b"
}
AFTER = {
  "skills/grange/SKILL.md": "b6fa1b08497b314b5246bd9fb2758a93b9a04727ea103b68083878ac6669d038",
  "skills/meta-checkpoint-guard/SKILL.md": "8f6f72cc7570e245c1306e9fb7a24f065b1dc225d37e9b27c7b444ab3df33338",
  "skills/meta-live-html-standard/SKILL.md": "026b49b6d2af6bb2655d7cf668974a12ab50097140bdb40dc184a53bc1e1c389",
  ".codex-plugin/plugin.json": "dcbd8578424efaafdad68d6e59a0035aeb7208cba9d30510698a35272c0f59ef",
  "plugin.json": "e3af9737b728307da5c2d1be3ee37a430a4b237cca97535123cf318c6f634651"
}
OLD = "## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ\nЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.\n"
BLOCKS = "# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)\n\nРешение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».\n\n## Правило\n\n1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.\n2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.\n3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.\n4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).\n5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.\n6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».\n7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills).\n\nЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).\n"
def digest(data):
    return hashlib.sha256(data).hexdigest()
def read_source(path):
    if path.is_dir():
        return {name: (path / name).read_bytes() for name in BEFORE}
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            names = {}
            for info in archive.infolist():
                name = info.filename.removeprefix("./")
                if name in BEFORE:
                    if name in names or info.file_size > 1024 * 1024:
                        raise ValueError("duplicate or oversized source: " + name)
                    names[name] = archive.read(info)
            return names
    with tarfile.open(path, "r:*") as archive:
        names = {}
        for info in archive:
            name = info.name.removeprefix("./")
            if name in BEFORE:
                if name in names or not info.isfile() or info.size > 1024 * 1024:
                    raise ValueError("invalid source: " + name)
                names[name] = archive.extractfile(info).read()
        return names
def transform(source):
    if set(source) != set(BEFORE):
        raise ValueError("missing source files: " + str(set(BEFORE) - set(source)))
    result = {}
    for name, raw in source.items():
        if digest(raw) != BEFORE[name]:
            raise ValueError("source changed; re-read current release: " + name)
        text = raw.decode("utf-8")
        if name.endswith("SKILL.md"):
            if not text.endswith(OLD):
                raise ValueError("unexpected old section: " + name)
            prefix = text[:-len(OLD)]
            updated = prefix + BLOCKS
            assert updated.startswith(prefix) and updated.count(BLOCKS) == 1
        else:
            manifest = json.loads(text)
            if manifest["name"] != "grange" or manifest["version"] != "0.1.19":
                raise ValueError("unexpected manifest: " + name)
            updated, count = re.subn(r'("version"\s*:\s*)"0\.1\.19"', r'\g<1>"0.1.20"', text)
            manifest["version"] = "0.1.20"
            if count != 1 or json.loads(updated) != manifest:
                raise ValueError("manifest drift: " + name)
        result[name] = updated.encode("utf-8")
        if digest(result[name]) != AFTER[name]:
            raise ValueError("unexpected output hash: " + name)
    return result
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.exists():
        raise FileExistsError(args.output)
    result = transform(read_source(args.source))
    with zipfile.ZipFile(args.output, "x", compression=zipfile.ZIP_DEFLATED) as archive:
        for name in sorted(result):
            archive.writestr(name, result[name])
    with zipfile.ZipFile(args.output) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(AFTER)
        assert all(digest(archive.read(name)) == AFTER[name] for name in AFTER)
    print("5/5 source and output hashes verified; overlay ready:", args.output)
if __name__ == "__main__":
    main()
