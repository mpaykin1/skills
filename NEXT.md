# R-real-ascii — NEXT

Claim: `claim/real-ascii/R-real-ascii`. Work: `work/real-ascii/R-real-ascii`. Current ChatGPT release: 0.4.6, `pluginrel_6b10ee8e8ca88191a39fdbd1d7098f2a`; plugin ID `plugins_6b0e71eea6f081919e400b2ff54414a6`.

- Проверены три SKILL.md текущего релиза: в каждом сокращённый блок A в конце, полного A и B нет. Манифесты 0.4.6. Источники A: 0fecca0c8d4b793c6944f26afc9832035b7aefff; B: 7f86bb8642181dbc3de06c73dc84792a3b6ced4b.
- Подготовлен воспроизводимый скрипт формирования overlay ZIP ниже. Он заменяет только сокращённый блок, добавляет оба канонических блока, меняет версии двух манифестов; оставшиеся файлы релиза не включаются в overlay. Скрипт пока не запускался на архиве: загрузка текущего архива в контейнер заблокирована (download не разрешён, curl DNS failure). Релиз НЕ обновлён, done не выставлен.

## Следующий шаг
1. Перечитать текущий релиз; если ID изменился, проверить правила повторно и не применять патч вслепую.
2. Получить архив текущего релиза разрешённым способом. Сохранить код ниже как apply.py; запустить `python apply.py current.tar.gz real-ascii-overlay.zip`.
3. Вызвать update_plugin для указанного ID с ZIP и актуальным expected_release_id. Перечитать все три SKILL.md, проверить точное присутствие обоих блоков, отсутствие дублей и сохранность прежних файлов. Только после этого выставить done.

```python
import json, pathlib, re, sys, tarfile, zipfile
# Overlay only five files; omitted assets are preserved by Plugin Creator.
source=pathlib.Path(sys.argv[1])
target=pathlib.Path(sys.argv[2])
paths=["skills/meta-checkpoint-guard/SKILL.md","skills/real-ascii/SKILL.md","skills/real-ascii-living-architecture/SKILL.md"]
rule_a="# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)\n\nРешение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».\n\n## Правило\n\n1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.\n2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.\n3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.\n4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).\n5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.\n6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».\n7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills)."
rule_b="ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26)."
marker="## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ"
def read(name):
    if zipfile.is_zipfile(source):
        with zipfile.ZipFile(source) as z:
            candidates=[n for n in z.namelist() if n==name or n=="./"+name]
            if len(candidates)!=1: raise ValueError(name)
            return z.read(candidates[0]).decode("utf-8")
    with tarfile.open(source,"r:*") as t:
        candidates=[m for m in t.getmembers() if m.isfile() and m.name in (name,"./"+name)]
        if len(candidates)!=1: raise ValueError(name)
        return t.extractfile(candidates[0]).read().decode("utf-8")
out={}
for path in paths:
    old=read(path)
    if rule_a in old and rule_b in old: continue
    i=old.rfind(marker)
    if i<0 or not old[i:].startswith(marker+"\nЗНАЧКИ, НЕ КВАДРАТИКИ") or "\n## " in old[i+len(marker):]:
        raise ValueError("Unexpected rule layout: "+path)
    out[path]=old[:i].rstrip()+"\n\n"+rule_a+"\n\n"+rule_b+"\n"
    assert out[path].count(rule_a)==out[path].count(rule_b)==1
for path in ["plugin.json",".codex-plugin/plugin.json"]:
    old=read(path)
    if json.loads(old)["version"]!="0.4.6": raise ValueError("Release changed")
    new,n=re.subn(r'("version"\s*:\s*)"0\.4\.6"',r'\g<1>"0.4.7"',old,count=1)
    assert n==1 and json.loads(new)["version"]=="0.4.7"
    out[path]=new
with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED) as z:
    for name,content in out.items(): z.writestr(name,content.encode("utf-8"))
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    for name in paths:
        if name in out:
            content=z.read(name).decode("utf-8")
            assert rule_a in content and rule_b in content
print(target)
```

## Продолжение 03.12, 07:19 UTC
- Без скачивания полного архива восстановлены точные исходные префиксы двух SKILL.md из get_plugin_files, FNV-1a UTF-16 совпал: real-ascii ea978b3b, real-ascii-living-architecture f55da83. Правила aa4cfd0e, оба манифеста до bump проверены (350480d1, 31d922b1). Собран частичный ZIP 11783 байт с двумя обновлёнными SKILL.md и манифестами 0.4.7; оставшийся guard пока не включён. ZIP не опубликован. 
- Следующий точный шаг: получить `skills/meta-checkpoint-guard/SKILL.md` текущего релиза через get_plugin_files; удалить только сокращённый финальный блок, trimEnd; ожидаемый префикс 14589 UTF-16 units, FNV-1a f02ba698. Добавить канонические A+B (hash aa4cfd0e с финальным LF), вложить в частичный ZIP или собрать весь overlay повторно. После проверки release ID вызвать update_plugin и проверить все три файла. Не считать done до readback.
- T13: новый push-run 47052994684 completed/success на 6d86acad; PR #131 открыт, draft, фактическая публикация не подтверждена. Чужие ветки не менялись.

## Завершение 03.12.2026
- Фактически опубликован приватный ChatGPT-пакет Real ASCII 0.4.7: https://chatgpt.com/plugins/plugins_6b0e71eea6f081919e400b2ff54414a6 ; release `pluginrel_6b1119c74a388191b608bc5514dba412`.
- Повторное чтение нового релиза подтвердило оба дословных блока ровно по одному разу во всех трёх SKILL.md. FNV-1a UTF-16: `skills/meta-checkpoint-guard/SKILL.md` d0072a0d; `skills/real-ascii/SKILL.md` 906c6ecc; `skills/real-ascii-living-architecture/SKILL.md` 79012d84. Оба манифеста 0.4.7; инвентарь 20 файлов, все 15 не включённых в overlay файлов на месте и прежних размеров. Приватность USER/PRIVATE сохранена. Игровые файлы не менялись; запуск игры и побайтовая проверка неизменённых файлов отдельно не выполнялись.
- Overlay SHA-256 `a907b9eceeb96c2d4cec2d56df0edeff682bacaca47d8bf791a4c5f4af518d02`. Обновление выполнено через частичный ZIP без скачивания полного архива.
- NEXT: создать `done/real-ascii/R-real-ascii` от этого коммита. Участок завершён по критериям R; синхронизация GitHub-версии скилла отдельно по T2/T8/T9. Не повторять обновление.
