#!/usr/bin/env python3
"""Проверка: каждый внедрённый в игру элемент эталона перенесён в правила скила.
Запуск: python3 check_fx_transfer.py <список-эталона.md> [references/cinematic-battle-fx.md]
Берёт из списка эталона элементы со статусом ✅ или 🟡+ в таблице «Стало», ищет их в строке
«Соответствие» справочника и проверяет, что каждый названный блок Cn существует и содержит код."""
import re,sys,pathlib
here=pathlib.Path(__file__).resolve().parent.parent
ref=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else here/'references'/'cinematic-battle-fx.md'
lst=pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
parts=re.split(r'^## После круга',lst,flags=re.M)[1:]  # только таблицы «стало после круга N»
lst='\n'.join(parts)
txt=ref.read_text(encoding='utf-8')
done=set()
for line in lst.splitlines():
    m=re.match(r'\|\s*(E\d+)\s*\|[^|]*\|\s*(✅|🟡\+)',line)
    if m: done.add(m.group(1))
mapline=txt.split('## Соответствие элементов эталона коду',1)[-1]
pairs=dict((e,re.findall(r'C\d+',cs)) for e,cs in re.findall(r'(E\d+)→([C\d,]+)',mapline))
blocks={}
for m in re.finditer(r'^### (C\d+) .*?(?=^### |^## |\Z)',txt,re.S|re.M): blocks[m.group(1)]=m.group(0)
bad=[]
for e in sorted(done,key=lambda s:int(s[1:])):
    if e not in pairs: bad.append(f'{e}: нет в соответствии'); continue
    for cn in pairs[e]:
        b=blocks.get(cn)
        if not b: bad.append(f'{e}: нет блока {cn}')
        elif '```' not in b: bad.append(f'{e}: в {cn} нет кода')
rules=re.findall(r'^- (R\d+) ',txt,re.M)
if len(rules)<10: bad.append(f'правил {len(rules)} < 10')
print(f'элементов внедрено: {len(done)}, перенесено в правила: {len(done)-len([b for b in bad if b.startswith("E")])}')
if bad: print('НЕ ХВАТАЕТ:','; '.join(bad)); sys.exit(1)
print('ОК: все внедрённые элементы описаны правилами и кодом')
