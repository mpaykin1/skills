# Сборка игры «Winter Noir: Giants» из частей assets/giganty.
#   python3 -I scripts/sobrat_giganty.py игра.html              — игра как есть (байт в байт = оригинал)
#   python3 -I scripts/sobrat_giganty.py игра.html --tekstury   — + слой TXL: 22 текстуры кодом
#   python3 -I scripts/sobrat_giganty.py игра.html --formy      — + TXL + Кузница форм (каждая копия предмета своя)
# Каждая вставка проверяется: якорь ровно один, иначе сборка падает.
import sys, os, json
here = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(here, '..', 'assets'); D = os.path.join(A, 'giganty')
args = [a for a in sys.argv[1:] if not a.startswith('--')]; fl = {a for a in sys.argv[1:] if a.startswith('--')}
dst = args[0] if args else 'giganty.html'; formy = '--formy' in fl; tex = formy or '--tekstury' in fl
HEAD = "/* Кузница пропастей. Внутри: delaunator, earcut (Mapbox, ISC); simplex-noise (Jonas Wagner), alea, poisson-disk-sampling (Kevin Chapelier), easystarjs (Bryce Neal), yuka (Yuka authors) — MIT; способы: Hydraulic-Erosion (Sebastian Lague), verlet-js, fullik — MIT */"
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
parts = []
for p in json.load(open(os.path.join(D, 'poryadok.json'), encoding='utf-8')):
    parts.append(HEAD + '\n' + rd(p) if p.startswith('03-') else rd(p))
s = '\n'.join(parts)
def put(s, a, b, name):
    n = s.count(a)
    if n != 1: sys.exit(f'якорь «{name}» найден {n} раз')
    return s.replace(a, b)
if tex:
    txl = rd('txl.js')
    if formy:
        a0 = "\n // 13 столбы и провода\n wires=[];"; a1 = "\n // лужи на дне оврагов"
        i, j = txl.index(a0), txl.index(a1)
        call = "\n // предметы ночи: Кузница форм (formy.js); без неё — простые копии ниже\n if(typeof FORMS!=='undefined')wires=FORMS.build({R,push,tube,quad,box,nrm,add3,mul,crs,HG,N,solid,far,edgeAt,rows,DBG,ISL,GM,W});else{"
        txl = txl[:i] + call + txl[i:j] + "\n }" + txl[j:]
        txl = put(txl, "\n else{float b=fb(wp.xz*6.+wp.y*4.);", "\n ${typeof FORMS!=='undefined'?FORMS.BARK:''}else{float b=fb(wp.xz*6.+wp.y*4.);", 'кора сухих деревьев')
        txl = put(txl, "\n c*=lit;if(k==2){", "\n ${typeof FORMS!=='undefined'?FORMS.PAL:''}c*=lit;if(k==2){", 'палитра игры и ветхость')
        txl = rd('formy.js') + '\n' + txl
    if formy:  # без чёрного экрана: игра — функция GAME(window, document, …), на потерю видеокарты — новый холст сам
        s = put(s, "const nightSeed=()=>query.get('seed')||", "const nightSeed=()=>(s=>(window.__WN_SEED=0,s))(window.__WN_SEED)||query.get('seed')||", 'зерно ночи после перезапуска')
        s = put(s, "<script>\n(async()=>{'use strict';", "<script>\nfunction GAME(window,document,requestAnimationFrame,setTimeout,addEventListener,location){return (async()=>{'use strict';", 'игра — функция')
        s = put(s, "})();</script></body></html>", "})()}\n" + rd('bez-chyornogo.js') + "__wnBoot();</script></body></html>", 'запуск поколения')
    for a, b, name in json.load(open(os.path.join(D, 'txl-yakorya.json'), encoding='utf-8')):
        s = put(s, a, b.replace('@@TXL@@', txl), name)
    t0, t1 = '<title>Winter Noir: Giants</title>', '<title>Winter Noir: Giants · ' + ('формы' if formy else 'текстуры') + '</title>'
    s = put(s, t0, t1, 'заголовок')
open(dst, 'w', encoding='utf-8').write(s)
print(dst, len(s.encode()) // 1024, 'КБ', '(+текстуры)' if tex else '', '(+формы)' if formy else '')
