#!/usr/bin/env python3
"""Бот-проверка «ПОЛОСА ЧЕРЕЗ ЭКРАН»: ищет на снимках игры прямую горизонтальную полосу,
которая тянется почти через всю ширину кадра (плоская вывеска, перекладина, панель-заглушка).
Запуск: python3 band_check.py снимок1.png [снимок2.png ...] [--share 0.8]
Выход 1 и строка FAIL, если полоса найдена; 0 и PASS — если нет.
Как считает: строку картинки считаем «краем», если яркость резко меняется сверху вниз.
Полоса = два таких края на расстоянии 3–25 % высоты, каждый непрерывно занимает ≥ share ширины,
а между ними цвет ровный (мало вертикальных краёв) — значит это одна плоская деталь, а не ряд домов."""
import sys
from PIL import Image, ImageFilter
args=[a for a in sys.argv[1:] if not a.startswith('--')];share=.8
if '--share' in sys.argv: share=float(sys.argv[sys.argv.index('--share')+1])
bad=0
for f in args:
    im=Image.open(f).convert('L');W,H=im.size;s=max(1,W//320);im=im.resize((W//s,H//s)).filter(ImageFilter.BoxBlur(3));W,H=im.size;p=im.load()   # размытие: глифы ASCII не рвут край
    top,bot=int(H*.12),int(H*.66)   # пол и земля внизу кадра законно лежат горизонтально — ищем выше
    def frac(y):  # доля ширины, где яркость резко меняется между y-2 и y+2
        return sum(1 for x in range(W) if abs(p[x,min(H-1,y+2)]-p[x,max(0,y-2)])>8)/W
    F=[frac(y) for y in range(H)]
    edges=[y for y in range(top,bot) if F[y]>=share-.1]
    found=[]
    for i,a in enumerate(edges):
        for b in edges[i+1:]:
            if not(H*.03<b-a<H*.25):continue
            mid=[F[y] for y in range(a+3,b-2)]
            if mid and min(mid)<.1 and sum(mid)/len(mid)<.35:found.append((a*s,b*s));break   # внутри ровная плоская деталь
        if found:break
    if found: bad+=1;print('FAIL',f,'полоса через экран между строками',found[0])
    else: print('PASS',f)
print('ИТОГ:', 'FAIL' if bad else 'PASS');sys.exit(1 if bad else 0)
