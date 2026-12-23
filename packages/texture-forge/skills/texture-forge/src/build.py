# Сборка: texture-forge.js (библиотека) + demo.html (одним файлом). Запуск: python3 -I build.py <папка src> <папка out>
import json,sys,re,os
src,out=sys.argv[1],sys.argv[2]; os.makedirs(out,exist_ok=True)
R=lambda f:open(os.path.join(src,f),encoding='utf-8').read()
def mini(g): # убрать комментарии и лишние пробелы (на видеокарту уходит то же самое)
    g=re.sub(r'//[^\n]*','',g); g=re.sub(r'[ \t]+',' ',g); g=re.sub(r'\n\s*\n+','\n',g); return g.strip()
parts={k:R(k+'.glsl') for k in ['core','recipes','wear','live','atmos','atmos2']}
api=R('api.js')
for k,v in parts.items(): api=api.replace("'/*%s*/'"%k.upper(),json.dumps(mini(v),ensure_ascii=False))
open(os.path.join(out,'texture-forge.js'),'w',encoding='utf-8').write(api)
# размеры (КБ кода на видеокарте) для меню
rec=re.split(r'\n(?=// )',parts['recipes']); recs={}
for b in rec:
    m=re.match(r'// (\d+) ',b)
    if m: recs[int(m.group(1))]=len(mini(b).encode())
live=re.split(r'\n(?= // \d+ )',parts['live']); lv={}
for b in live:
    m=re.match(r' // (\d+) ',b)
    if m: lv[int(m.group(1))]=len(mini(b).encode())
names=[('Камень','кладка из неровных камней или скала с пластами'),('Кирпич','4 перевязки, пережжённые и выпавшие кирпичи'),('Бетон','поры, швы опалубки, дыры стяжек, подтёки'),
('Штукатурка','мазки шпателем, краска, заплатки'),('Металл','листы, швы, заклёпки, шлифовка, краска или голый'),('Ржавчина','язвы, отслоения, окалина'),
('Дерево','доски, кольца, волокна, сучки, щели, облезлая краска'),('Ткань','нити, клетка или полоса, пятна, потёртость'),('Плитка','квадрат, кабанчик, шестиугольник; сколы, выпавшие'),('Стекло','грязная плёнка, потёки, царапины')]
live_names={1:('Стены дышат','штукатурка медленно вздувается и опадает'),2:('Кровь за спиной','проступает, пока не смотришь, уходит, когда повернёшься'),
3:('Царапины-надписи','появляются на стене, мимо которой прошёл'),4:('Вены в трещинах','жилы пульсируют под фонарём'),5:('Обои слезают','под ними старые обои с детскими рисунками'),
6:('Лица в сырости','видны только краем глаза'),7:('Ладони на стекле','проступают изнутри одна за другой'),8:('Ржавчина ползёт','от места, где коснулись'),
9:('Трещина за шагами','плитка трескается и бежит следом'),10:('Кровь в луче фонаря','видна только в свете, как под ультрафиолетом'),11:('Надписи на запотевшем стекле','пальцем, буква за буквой'),12:('Сучки-глаза','моргают, жмурятся от фонаря')}
order=[1,2,3,4,5,6,7,8,9,10,11,12]
A=parts['atmos']+'\n'+parts['atmos2']
def fsz(*names):
    t=0
    for n in names:
        ms=[len(mini(m.group(0)).encode()) for m in re.finditer(r'\n[a-zA-Z0-9]+ '+n+r'\(.*?\n(?=[a-zA-Z/]|$)',A,re.S)]
        t+=max(ms) if ms else 0
    return t
fam=[('Мокрое, лёд, грязь, нефть','5 видов поверхности с отражениями фонарей, фар и стоп-сигналов',fsz('tfWet','tfReflect')),
('Слоистый туман','до 4 пластов, ползут с разной скоростью, из них выплывают дома',fsz('tfFog','tfSkyline')),
('Ореолы','мягкий, кольцо 22°, лучи инея, радужный венец',fsz('tfHaloOne','tfHalo')),
('Живое небо','тучи, луна с фазой, звёзды, далёкие вспышки',fsz('tfSky','tfCloud','tfFlash','tfMoonDir')),
('Налипание','снег, иней, грязь, пепел; сдувается на скорости',fsz('tfAccum')),
('Дождь со снегом','смывает кровь и рябит отражения, потом подмерзает глазурью',fsz('tfSleet','tfFlakes')),
('Иней на стекле','растёт от рамы, пока стоишь; тает кругом от огня. Папоротник, перья, звёзды',fsz('tfFrostGlass')),
('Позёмка','снег, пепел или песок змеями по дороге, в порыв быстрее',fsz('tfDrift')),
('Пар из люков','белый, густой, больной зелёный; гнётся по ветру',fsz('tfSteam','tfManhole')),
('Сияние и луна','зелёное, красное, фиолетовое сияние; кровавая луна, затмение',fsz('tfSkyX')),
('Тонкий лёд','лёд на лужах трескается под колёсами: звезда, паутина, полосы',fsz('tfThinIce')),
('Метель волнами','даль пропадает и возвращается: волны, порывы, вихри',fsz('tfBlizzard')),
('Живые окна','зажигаются и гаснут по одному, отражаются в мокрой дороге',fsz('tfSkyline')),
('Тени','без теневых карт: окно, ветки, жалюзи, проходящая фигура, углы',fsz('tfShade')),
('Порывы ветра','один порыв на все эффекты: ровно, порывами, буря, крутит',fsz('tfGust','tfWind')),
('Лучи и блики','лучи фонарей, фар, луны, солнца; искры на снегу и льду',fsz('tfRays','tfGlint')),
('Пыль','плёнка, мазки ладоней, следы ног, к углам; пылинки в луче',fsz('tfDust','tfMotes')),
('Паутина','колесо, полотно, свисающие нити, пыльная; дрожит от сквозняка',fsz('tfWeb','tfWebW'))]
kb=lambda b:('%.1f'%(b/1024)).replace('.',',')
items=[{'name':n,'desc':d,'kb':kb(recs.get(i+1,0))} for i,(n,d) in enumerate(names)]+[{'name':live_names[k][0],'desc':live_names[k][1],'kb':kb(lv.get(k,0))} for k in order]+[{'name':n,'desc':d,'kb':kb(z)} for n,d,z in fam]
corekb=len(mini(parts['core']).encode())+len(mini(parts['wear']).encode())
info={'items':items,'total':'Ядро и износ — %s КБ, вся библиотека — %s КБ.'%(kb(corekb),kb(len(api.encode())))}
html=R('template.html').replace('/*INFO*/',json.dumps(info,ensure_ascii=False)).replace('/*TF*/',api.replace('</script','<\\/script')).replace('/*DEMO*/',R('demo.js'))
open(os.path.join(out,'demo.html'),'w',encoding='utf-8').write(html)
json.dump({'recipes':recs,'live':lv,'atmos':{n:z for n,_,z in fam},'atmos_total':len(mini(A).encode()),'core_wear':corekb,'lib':len(api.encode()),'demo':len(html.encode())},open(os.path.join(out,'sizes.json'),'w'),indent=1)
print(json.dumps({'lib':len(api.encode()),'demo':len(html.encode()),'core_wear':corekb,'recipes':recs,'live':lv}))
