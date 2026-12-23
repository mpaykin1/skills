# Каталог

`T` — Three, `L` — свет. У всего с `update` вызывай его каждый кадр с `dt` в секундах.

## Модели — `await VF.models.make(T,L,id,{position,yaw,scale,snow,rust,moss,wet,tint,paint,glow,tail})`

Машины: sedan-dark, sedan-headlights, wagon-snow, sedan-graphite, sedan-old, van-square, parking-buried. Дома: house-residential, garages, substation, shelter, fence, sidewalk. Дорога: road-barriers, barrier-section, road-sign, street-lamp, parking-lamp, entry-lamp, bridge-lamp, bridge-deck, coast-road. Природа и вода: ship-large, ice-floes, mountains, spruce-1…3, shrub. Молнии: bolt-1…4.

Перекрасить машину: `{tint:[.30,.05,.04],paint:true}`. Где горит лампа фонаря: `mesh.userData.vf.lampAt` (местные координаты).

- `VF.models.rigCar(L,car,{single,power})` → `rig.update()` каждый кадр: фары едут с машиной.
- `VF.models.ground(T,L,{road,snow,wet,seg})` — земля; высота под ногами `ground.groundHeight(x,z)`.
- `VF.models.truss(T,L,{length,snow})` — ферма моста; `VF.models.tree(T,L,{seed,height,snow})` — каждое семечко другое дерево.
- `VF.materials.weather(mesh.material,{snow,rust,moss,wet,glow})` — менять износ в игре.

## Новые вещи — `VF.recipes.make(T,L,id,{seed,snow,rust,moss,wet,tint})` → `root`, `update(dt,событие)`

phone-booth `{open,ringing}` · gear-gate `{open}` · clock `{fast}` · well `{lift}` · boat `{row}` · swing `{wind}` · music-box `{open,speed}` · windpump `{wind}` · tomb `{open}` · radio `{power}` · crane `{yaw,lift}`. Без события вещь живёт сама.

## Герой — `await VF.hero.make(T,L,{gait})`

Походки: measured, brisk, watchful, wind, stealth, heavy, urgent, quiet. `hero.setGait(имя)`; каждый кадр `hero.update(dt,{speed,wind,look})`. Чтобы ноги не скользили, двигай `hero.root` со скоростью, которую передал в `speed`; родная скорость походки — `hero.naturalSpeed()`.

## Существа

- `VF.creatures.peeker(T,L,{kind,seed,scale,extra})` → `mesh`, `update(dt,{approach,press})`. Виды: original, long-jaw, split-mask, many-eyes, pale-claws. Добавки `extra`: fangs, ridges, eyes, horns, antlers, spines. Смотрит в +Z, низ ладоней в нуле. `approach` 0–1 — выползает, `press` 0–1 — вжимается ладонями.
- `VF.creatures.tentacles(T,L,{kind,seed,count,floor,avoid})` → `group`, `update(dt,{extend,grab,camera,height})`, `strike()`, `emerged`. Виды: original, whips, constrictors, feelers, hooked-roots. Тянутся в +X, `floor` — пол относительно точки выхода, `avoid(c)` сдвигает точку от препятствия.

## Оружие, выстрелы, стекло

- `await VF.combat.weapon(T,L,{kind})` — original, lance, coil, prism, scatter, pulse. Ствол в +X, срез в нуле. `fire()`, `update(dt)`.
- `const s=VF.combat.shots(T,L,scene,{max:4}); s.fire(вид,откуда,куда,{length,seed}); s.update(dt,camera)` — electric, pulse, beam, scatter, tracer, frost. Векторы Three.
- `VF.combat.glass(T,L,{width,height,floor,kind})` → `root`, `crack(u,v,сила)`, `smash(u,v)`, `repair()`, `update(dt)`; виды — `VF.combat.glassKinds`. u,v — точка удара 0–1.

## Погода

- `VF.weather.make(T,L,вид,{floor,seed,box})` → `mesh`, `strength`, `update(dt,{camera,height,gust})`. Виды: snow, blizzard, rain, ash, dust, embers, spores. `height` — высота холста в пикселях.
- `await VF.weather.storm(T,L,{every,distance,scale,power})` → `root`, `strike()`, `update(dt)`.
- `VF.weather.sky(T,L,{top,horizon,glow,stars,clouds,moon})` → `mesh`.

## Залы Afterlight

`const h=VF.halls.open(T,{hall,seed,machineSeed,mood:'horror'|'day',reflection,machines,wallMachine})` — pool, pump, garden, cistern, laundry, winter, rotor, complex, gothic. Затем `scene.add(h.root); h.root.background=null; scene.background=new T.Color(h.air.background); scene.fog=new T.FogExp2(h.air.fog,h.air.density); h.economy(L,3)`. Каждый кадр `h.update(dt,renderer,camera)`. Для ходьбы: `h.spawn`, `h.layout.bounds`, `h.colliders` (minX, maxX, minZ, maxZ). Проход закрывает и машина на стене — образец в полигоне, функция `free`. `h.skipped` должен быть пуст.

`complex` с машиной на стене даёт 182 отрисовки — больше телефонного предела; на телефоне открывай его с `wallMachine:false` (112).

- `VF.halls.wallMachine(T,scene,{family,width,height,depth,x,y,z,yaw})` → `await ready`, `update(dt,скорость)`. Семьи названы как залы.
- `VF.halls.machineRow(T,scene,[{family,x,z,yaw,scale}],{seed})` — boiler, barrel, flywheel, valve, piston, roller, pump, gauge.
- `VF.corridor.build(T,scene,{plan:VF.corridor.plan(вид,seed),materials:VF.halls.materials(T)})` — tunnel, greenhouse, reservoir, extractor; середина дороги `plan.center(z)`, путь в −Z.
- `VF.surface.age(...)` — ржавчина и потёки на материале игры; `VF.surface.leaks(T,scene,[точки],{floorY,rate})` — капли и лужи.

Залам нужны части сборки `afterlight` (и `corridors` для проездов).

Уборка: у систем есть `dispose()`, для остального `VF.disposeTree(root)`.
