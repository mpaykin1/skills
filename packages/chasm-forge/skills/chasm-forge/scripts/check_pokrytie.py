# Скилл умеет всё, что умеет игра «Winter Noir: Giants»? Проверка без браузера, три прохода (игра, +текстуры, +формы).
#   python3 -I scripts/check_pokrytie.py [оригинал.html [v2_текстуры.html]]
# 1) сборка из частей; с оригиналами — сверка байт в байт; 2) список систем игры: у каждой метки в своей части и строка в карте
# references/KARTA_GIGANTOV.md; 3) сквозные сверки: каждая кнопка, которую ищет код, есть на странице; каждый вызванный эффект
# и звук где-то описан; каждая форма Кузницы форм есть в formy.js и в карте. Итог: «ИТОГ: PASS».
import sys, os, re, json, subprocess, tempfile
here = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(here, '..', 'assets', 'giganty'); KARTA = os.path.join(here, '..', 'references', 'KARTA_GIGANTOV.md')
# система игры: (имя в карте, часть, метки — всё должно найтись в собранной игре)
SYS = [
 ('экран и кнопки-значки, меню ☰, затемнение', '00-stranica.html', ['id="menu"', 'id="act"', 'id="jump"', 'id="roll"', 'id="dark"']),
 ('меню: продолжить, рекорды, бой, фильм, свободный взгляд, кадры, звук, пауза', '00-stranica.html', ['id="res"', 'id="recs"', 'id="game"', 'id="film"', 'id="free"', 'id="holds"', 'id="snd"', 'id="pause"']),
 ('верх экрана: жизни, угли, путь к гиганту, цель ночи', '00-stranica.html', ['id="hud"', 'id="hp"', 'id="em"', 'id="path"', 'id="goal"']),
 ('джойстик, клавиши, подсказка клавиш', '00-stranica.html', ['id="joy"', 'id="stick"', 'id="keys"']),
 ('данные мира: сетки героя, дороги, снега, деревьев, фонаря, машины', '../igra/01-dannye-mira.txt', ['id="scene-data"']),
 ('движок пропастей с ночами', '03-dvizhok-giganty.min.js', ['nightGround', 'giantSize', 'chasmWidth', 'toughness', 'quickness', 'price', 'judgeBeast', 'cutMesh']),
 ('шейдеры земли, ткани, неба, тумана, мокрой дороги', '../igra/04-mir-svet-tuman.js', ['roadShine', 'vec3 sky(']),
 ('6 тел монстров из чёрной листвы: Горбун, Паук, Змей, Ворон, Олень, Дерево', '../igra/05-monstry-tela.js', ['MON']),
 ('движения героя (Quaternius / Mesh2Motion, CC0)', '../igra/06-dvizheniya-geroya.js', ['ANIMDATA']),
 ('скелет 22 кости и плащ из 90 узлов ткани', '07-skelet-i-plashch.js', ['function cloth(', 'KG=']),
 ('меч: сталь, дол с рунами, гарда, навершие', '../igra/08-mech.js', ['SW=']),
 ('движок эффектов и рецепты', '../igra/09-effekty-dvizhok.js', ['recipes:']),
 ('большой мир: высота земли, деревья, дальние сугробы', '12-zemlya-derevya.js', ['HG0=', 'WOOD=', 'Дальние сугробы']),
 ('бесконечные ночи: сохранение, рост, зерно ночи', '12-zemlya-derevya.js', ['БЕСКОНЕЧНЫЕ НОЧИ', 'STORE', 'nightLand', 'nightSeed']),
 ('языки ru/en и Playgama', '12-zemlya-derevya.js', ['__LANG', 'PG.event']),
 ('пропасти, трещины, овраг, падение, лапы за край, землетрясение', '13-propasti.js', ['abyssTick', 'createEdgeGuard', 'createCrossing', 'reach']),
 ('тлеющие листья — сила прыжка, шкала из 12 листьев', '13b-listya-sila-pryzhka.js', ['EN=', 'LV=']),
 ('кузница монстров и гиганты до 48 м', '13c-monstry-kuznica-giganty.js', ['BEASTS', 'spawnGiant']),
 ('захват, бросок, птица, бег по гиганту, удары в прыжке и в падении', '13d-zahvat-beg-udary-v-vozduhe.js', ['seize', 'carryTick', 'thrownTick', 'rideFloor', 'kickUp', 'shakeTick', 'airStrike', 'diveStart']),
 ('волны монстров, раны, смерть 6 видов', '14-monstry-boy-volny.js', ['waveTick', 'HPS', 'TINT']),
 ('герой: ходьба, бег, прыжок, полёт на силе, сальто, кувырок, серия ударов', '15-geroy-boy.js', ['НЕЗНАКОМЕЦ']),
 ('меч в кулаке, след, попадания', '16-mech-udary-sled.js', ['drawSword']),
 ('тяжёлая камера с запаздыванием', '18-kamera.js', ['camView']),
 ('ночи: вступление, путь к гиганту, новый мир, карточки усилений, поражение — шаг назад', '18-kamera.js', ['INTRO', 'openNight', 'closeNight', 'buy(', 'openDead', 'closeDead', 'regrow']),
 ('кадр: замедление удара, автокачество', '19-kadr.js', ['quality']),
 ('звук: музыка, удары, рык, шаги, ветер, гигант, включение на iPhone', '20-zvuk.js', ['unlock', 'wind', 'giant']),
 ('рисование, отражения, режимы фильм и кадры', '21-risovanie-i-upravlenie.js', ['setMode(', 'poseAt', 'NoirWorld', 'webglError']),
 ('слой текстур TXL: 22 детали кодом', 'txl.js', ['const TXL=']),
 ('Кузница форм: каждая копия предмета своя', 'formy.js', ['const FORMS=']),
 ('палитра игры и ветхость металла: ржавчина, заклёпки, болты, дыры', 'formy.js', ['const PAL=', 'PAL_S', 'discard']),
 ('без чёрного экрана: новый холст сам при потере видеокарты', 'bez-chyornogo.js', ['__wnBoot', 'webglcontextlost']),
]
def asm(mode):
    t = os.path.join(tempfile.gettempdir(), f'pokr-{os.getpid()}-{mode or "0"}.html')
    subprocess.run([sys.executable, '-I', os.path.join(here, 'sobrat_giganty.py'), t] + ([mode] if mode else []), check=True, capture_output=True)
    s = open(t, encoding='utf-8').read(); os.remove(t); return s
bad = []; karta = open(KARTA, encoding='utf-8').read() if os.path.exists(KARTA) else ''
orig = [open(p, encoding='utf-8').read() if os.path.exists(p) else None for p in sys.argv[1:3]] + [None, None]
for prohod, mode in enumerate(['', '--tekstury', '--formy'], 1):
    s = asm(mode); print(f'проход {prohod} {mode or "игра"}: {len(s.encode()) // 1024} КБ')
    if mode == '' and orig[0] is not None: (print('  оригинал байт в байт: да') if s == orig[0] else bad.append('сборка ≠ оригинал'))
    if mode == '--tekstury' and orig[1] is not None: (print('  версия с текстурами байт в байт: да') if s == orig[1] else bad.append('сборка ≠ v2'))
    for name, part, marks in SYS:
        if part in ('txl.js',) and not mode or part in ('formy.js', 'bez-chyornogo.js') and mode != '--formy': continue
        miss = [m for m in marks if m not in s]
        pf = os.path.normpath(os.path.join(D, part)); ptxt = open(pf, encoding='utf-8').read() if os.path.exists(pf) else ''
        if not ptxt: miss.append('нет части ' + part)
        elif part != '../igra/01-dannye-mira.txt': miss += [m for m in marks if m not in ptxt and m not in ('id="scene-data"',)]
        if name not in karta: miss.append('нет строки в карте')
        if miss: bad.append(f'{name}: {miss}')
    ids = set(re.findall(r'\bid="([\w-]+)"', s)); used = set(re.findall(r"getElementById\('([\w-]+)'\)", s)) | set(re.findall(r"\$\('([\w-]+)'\)", s))
    for i in sorted(used - ids): bad.append(f'кнопка {i}: код ищет, а на странице нет')
    for fx in sorted(set(re.findall(r"FX\.play\('(\w+)'", s))):
        if not re.search(r'\b' + fx + r'"?\s*:', s): bad.append(f'эффект {fx}: вызван, но не описан')
    for sn in sorted(set(re.findall(r'\bSND\.(\w+)\s*\(', s))):
        if not re.search(r'\b' + sn + r'\s*[(:=]', s.split('ЗВУК: тёплый')[-1]): bad.append(f'звук {sn}: вызван, но не описан')
    print(f'  систем {len(SYS)}, кнопок {len(used)}, эффектов {len(set(re.findall(chr(70)+r"X\.play\(.(\w+)", s)))}, звуков {len(set(re.findall(r"SND\.(\w+)\s*\(", s)))}')
fm = open(os.path.join(D, 'formy.js'), encoding='utf-8').read(); kinds = json.loads(re.search(r"kinds:(\[[^\]]*\])", fm).group(1).replace("'", '"'))
for k in kinds:
    if f"pass('{k}'" not in fm: bad.append(f'форма {k}: нет в formy.js')
    if f'`{k}`' not in karta: bad.append(f'форма {k}: нет в карте')
print(f'форм Кузницы форм: {len(kinds)}')
for b in bad: print('  НЕТ', b)
print('ИТОГ:', 'PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
