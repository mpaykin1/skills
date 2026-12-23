# Встраивание

## 1. Земля
```js
const G = ChasmForge.createGround({ seed, x0:-15, z0:-16, size:28,   // квадрат карты, м; край боя + 3 м
  base:(x,z)=>старая_высота, center:[0,0], radius:10, start:[0,1],   // где дерутся, где появляется герой
  avoid:[[x,z,r],…],                                                // деревья, столбы, дома
  ravine:{x,z,len:6.5,wid:3,ang:.9}, cracks:8 });                    // ravine:null — без оврага
```
Старую функцию высоты заменить на `G.height(x,z)` (она уже с оврагом). `G.edge(x,z)` < 0 — пропасть, > 0 — метров до края. Пыли и обломкам отдавать высоту −14, когда `edge<-.05`: они улетят вниз.

Овраг рисует своя сетка `G.ravineMesh()` → `{p,i}` с материалом старой земли.

## 2а. Рисование, чистый WebGL2
```js
const C = ChasmForge.createChasmRenderer(gl, G, { head: GLSL_ИГРЫ, setShared: p => ставит_её_юниформы });
```
`head` — кусок GLSL с `eye, lamp, tm, hash, no, fb, sky(dir)`; без него берётся простой серый туман.
В фрагментный шейдер старой земли добавить `ChasmForge.GROUND_GLSL`; в начале `main`: `if(!cfCut(wp.xz,false))discard;`, для сетки оврага `cfCut(wp.xz,true)`; в конце цвета: `c=cfShade(c,wp.xz,no(wp.xz*5.3));`.
Каждый кадр: `C.bindGround(имя=>uniform)` при рисовании земли, потом `C.ropes.step(dt,t,вправо_камеры)` и `C.draw(viewProj,{eye,time,flashPos,flash})`.

## 2б. Рисование, Three.js
```js
import { createThreeChasm } from './three.js';
const C = createThreeChasm(THREE, G); scene.add(C.group);
C.patch(материалЗемли); C.patch(материалОврага, true); C.update(dt, time, camera);
```
Полный пример: `assets/src/demo-three.js`.

## 3. Герой
```js
const ED = ChasmForge.createEdgeGuard(G);
// каждый шаг, после движения: h={x,z,air,brave}; brave = бежит или кувыркается сам
if (ED.check(h,dt)==='fall') начать_падение();         // поставить ED.down=1
// касание земли в прыжке: if(ED.land(h)) приземлился; иначе лететь дальше
// пока падает: ED.inside(h); глубже 7 м: [x,z]=ED.back(); ED.down=0
```
В воздухе над пропастью немного прибавить скорость (×1,15): прыжок прощает ошибку.

## 4. Монстры
```js
const X = ChasmForge.createCrossing(G,{center,radius,block:(x,z)=>дерево, on:(событие,m)=>звук_и_пыль});
X.brain(m,'climber'); m.hangH = рост_до_плеч;
const c = X.step(m,{x,z,down:герой_падает},dt);
// null — обычное поведение игры; иначе взять c.x,c.y,c.z,c.face.
// c.busy — не атаковать; c.hang 0…1 и c.rim — висит, лапы к краю; c.gone — упал насовсем
X.slip(m,.4)      // столкнули в пропасть: 40 % успеет схватиться
X.unhook(m,.65)   // ударили висящего
X.crawlOut(m,x,z) // вылезает из бездны у точки
```
Обычных (не летающих) монстров вне `step` держать не ближе 0,34 м к краю через `G.away`.
Лапы: `reach([плечо,локоть,кисть], точка_на_кромке)`.

## 5. Падение и возврат
```js
const FL = ChasmForge.createFall(G, ED, { on:(e,d)=>{ /* 'drop' звук; 'dark' true|false затемнить; 'back' {x,z,yaw} снять здоровье, камеру за спину */ } });
FL.start(hero);                       // вместо ручного ED.down=1
if (FL.update(hero,dt)) return;       // пока true — герой падает; hero: {x,y,z,vx,vy,vz,air}
кнопка.мигает = !hero.air && ChasmForge.jumpHint(G,hero.x,hero.z,yaw);
```
## 6. Лапы
`gripArms([[плечо,локоть,кисть],…], c)` → новые точки, когда `c.hang>0`.

## 7. Землетрясение
```js
const Q = ChasmForge.createQuake(G, { upload:()=>C.upload(), hero:()=>[hero.x,hero.z], busy:()=>FL.active,
  on:(e,d)=>{ /* 'warn','open' — звук quake; 'dust','crumble' {x,z} — эффект; 'shake' сила; 'done' */ } });
Q.start();  Q.update(dt);
```
Работает и с WebGL2, и с Three.js (`C.upload` есть у обоих).

## 8. Звук
`const S = ChasmForge.createChasmSound(audioContext, громкость)` → `S.quake()`, `S.drop()`, `S.crumble()`.

## 9. Сила прыжка
```js
const EN = ChasmForge.createJumpPower();            // EN.v — сколько есть, EN.max
EN.add(1);                                          // подобрал лист
EN.start(hero.y);                                   // в момент прыжка
const flying = EN.fly(h, направление_или_null, кнопка_зажата, dt);  // h:{x,y,z,vx,vy,vz}; true — тяжесть не прибавлять
EN.need(ширина);                                    // сколько усилений нужно
```
Кнопка прыжка: нажал — обычный прыжок, держит — летит дальше, отпустил — падает. Без направления летит вверх (к голове гиганта).

## 10. Новые монстры
```js
const prev = [], M = ChasmForge.makeBeast('мир7-1', prev, { giant:false });
// M.pose(t, m, o) каждый кадр: m = {w: пройденный путь, mv 0…1 идёт, atk −0.2…1 удар, jaw, look, wake, kn 0…1 колено}
// o.b(от, толщина, до, толщина) — кость, o.e(точка, размер) — глаз: набросать на кости листья, шерсть, камень — что подходит игре
// M.sc масштаб, M.hp, M.eye цвет глаз, M.nature характер для X.brain, M.legs номера костей ног, M.fly
```
Живой образец обшивки листьями — `assets/igra/05-monstry-tela.js` (`rec`, `leaves`), гиганты — `13c-monstry-kuznica-giganty.js`.

## 11. Бег по телу гиганта
Тело — `o = { n, A:Float32Array[x,y,z,r…], B:[…] }`: концы костей в мире.
```js
const R = ChasmForge.createRider();
// перед ходом героя: тело уже сдвинулось — везём стоящего
if (on) { const d = R.move(on.o, hero, on.yaw); hero[0]+=d[0]; hero[1]+=d[1]; hero[2]+=d[2]; }
// после хода: что под ногами. В воздухе запас .35 + скорость·dt, на теле 1.05 (бег в гору), с земли .62
const t = ChasmForge.bodyTop(on.o, x, z, y + запас);     // {y,i,t,up} или null; up<1 — круто, замедлить
if (t) R.at(on.o, t.i, t.t, on.yaw); else упал();
const s = ChasmForge.bodySide(o, x, y+.9, z, .7+рост*.03); // рядом бок тела: прыжок = толчок вверх, вести к верхнему концу кости s.i
```
На теле не проверять пропасть под ногами и деревья.

## 12. Захват и бросок
```js
const S = ChasmForge.createStruggle({need:5}); S.reset(7); if (S.add()) вырвался(); S.tick(dt);
const [плечо,локоть,кисть] = ChasmForge.stretchArm([p,e,h], цель, k);   // k 0…1 дотянулась
const [x,z] = ChasmForge.landingSpot(G, [hx,hz], {near:10, far:24, dir:угол, block:дерево});
const v = ChasmForge.throwTo(hero, [x, G.height(x,z), z], T=даль/10.5, тяжесть);
```
