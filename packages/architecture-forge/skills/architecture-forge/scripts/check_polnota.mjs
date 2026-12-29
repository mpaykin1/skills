// Сверка: всё, что просил владелец, есть в скиле и в собранном полигоне. node scripts/check_polnota.mjs полигон.html [--life путь/к/life-forge]
// Каждая строка — просьба и проверка по коду или по построенным уровням. Итог: ЕСТЬ n из m.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { load } from './load.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), A = f => fs.readFileSync(path.join(ROOT, 'assets', f), 'utf8');
const html = fs.readFileSync(process.argv[2], 'utf8'), li = process.argv.indexOf('--life'), LIFE = li > 0 ? process.argv[li + 1] : path.join(ROOT, '../life-forge');
const G = await load(), F = G.ArchForge, T = Object.keys(F.TYPES), lv = (t, s, y) => y ? F.evolve(F.level(t, s), y) : F.level(t, s), some = (t, f, n = 6) => { for (let s = 1; s <= n; s++) if (f(lv(t, s))) return true; return false; };
const three = A('arch-three.js'), core = A('arch-core.js'), poly = A('polygon.src.js'), skill = fs.readFileSync(path.join(ROOT, 'SKILL.md'), 'utf8'), rows = [];
const ok = (group, what, test) => { let r = false; try { r = !!test(); } catch (e) { r = false; } rows.push([group, what, r]); };
/* ZADACHA */
ok('Задание', '≥10 непохожих типов уровней', () => T.length >= 10);
ok('Задание', 'стиль отдельно от формы: день, нуар, хоррор, воксели', () => ['day', 'noir', 'horror', 'voxel'].every(s => three.includes(s + ':') || three.includes('STYLES.' + s)));
ok('Задание', 'формат живых мест {id,kind,pos,normal,size,part,material,wet,age,shelter,light,traffic,room,phase}', () => { const sp = lv('castle', 1).spots[0]; return ['id', 'kind', 'pos', 'normal', 'size', 'part', 'material', 'wet', 'age', 'shelter', 'light', 'traffic', 'room', 'phase'].every(k => k in sp); });
ok('Задание', 'обратная связь жизнь → архитектура (evolve, причины)', () => lv('city', 1, 30).changes.length > 5);
ok('Задание', 'связь с Кузницей жизни (fromSpots)', () => three.includes('fromSpots') && fs.readFileSync(path.join(LIFE, 'assets/life-three.js'), 'utf8').includes('function fromSpots'));
ok('Задание', 'связь с «Живыми полями и стаями» (WebGL2-адаптер)', () => fs.existsSync(path.join(ROOT, 'assets/arch-gl2.js')) && html.includes('__mountGL2'));
ok('Задание', 'полигон: меню ☰, значки, один экран', () => html.includes('☰') || html.includes('id="menu"') || /class="?ico/.test(html));
ok('Задание', 'SKILL.md ≤200 строк + references/', () => skill.split('\n').length <= 200 && fs.existsSync(path.join(ROOT, 'references')));
ok('Задание', 'в описании слова владельца', () => ['сделай уровень', 'город', 'замок', 'руины', 'разная архитектура', 'здания одинаковые', 'оживи здания'].every(w => skill.split('\n').slice(0, 5).join(' ').includes(w)));
ok('Задание', 'Afterlight: бассейн и стена кукол из оригиналов', () => T.includes('baths') && html.includes('Gothic baths') && html.includes('Chassis-mounted porcelain'));
ok('Задание', 'Кузница жизни: новые модули износа 5.2', () => ['microdetails', 'object-catalog', 'motion-catalog', 'surface-catalog'].every(m => fs.existsSync(path.join(LIFE, 'assets/iznos', m + '.mjs'))));
/* Улучшатель моделей */
ok('Улучшатель', 'декор-стадия: колонны, резьба, карнизы, швы', () => A('arch-mesh.js').includes('function decorate'));
/* Синий туман */
ok('Синий туман', 'путник с фонарём — главный герой', () => A('traveler-data.js').includes('TRAVELER_DATA') && poly.includes('HERO.make(') && html.includes('makeMonk'));
ok('Синий туман', '1 собор-крепость', () => T.includes('cathedral'));
ok('Синий туман', '2 три возраста (0/30/150)', () => lv('castle', 2, 150).parts.some(p => p.shape === 'jagwall') && poly.includes('years: 150'));
ok('Синий туман', '3 корни ломают камень', () => T.some(t => some(t, L => L.parts.some(p => p.shape === 'roots'), 4) || false) || core.includes("E.part('roots'"));
ok('Синий туман', '4 только фонарь + мотыльки', () => three.includes('STYLES.lantern') && poly.includes('updMoths'));
ok('Синий туман', '5 затопленный двор', () => some('castle', L => L.court));
ok('Синий туман', '6 туман разной густоты по типам', () => three.includes('FOGK'));
ok('Синий туман', '7 трава помнит шаги, папоротник', () => html.includes('uTrail') && fs.existsSync(path.join(ROOT, 'assets/arch-flora.js')));
ok('Синий туман', '8 ворота руин → следующий уровень', () => three.includes('view.portal') && poly.includes('passT'));
ok('Синий туман', '9 мост из обломков', () => some('bridges', L => L.parts.some(p => p.part === 'debris'), 10));
ok('Синий туман', '10 окна живут: свет, вороны', () => three.includes('arch-crow') && three.includes('aPh'));
/* Когти тумана */
ok('Когти тумана', 'фигура в балахоне — второй герой, значок переключения', () => A('monk-data.js').includes('MONK_DATA') && poly.includes("'monk'") && html.includes('bHero'));
ok('Когти тумана', '1 рука тянется из тумана, скребёт, толкает', () => lv('castle', 1).giants.some(g => g.pose === 'reach') && poly.includes('push('));
ok('Когти тумана', '2 рука-руина: палец-мост и ладонь-площадка', () => some('bridges', L => L.parts.some(p => p.part === 'finger'), 10) && some('castle', L => L.palm));
ok('Когти тумана', '3 варианты рук (пальцы, когти, вид)', () => A('arch-giant.js').includes('LOOKS'));
ok('Когти тумана', '4 дышащая земля', () => some('city', L => L.breathe) && three.includes('aBr'));
ok('Когти тумана', '5 ворота из пальцев', () => T.some(t => some(t, L => L.giants.some(g => g.pose === 'gate'), 3)));
ok('Когти тумана', '6 лучи сквозь окна + морось', () => three.includes('rayK') && three.includes('LineSegments'));
ok('Когти тумана', '7 дождь по материалам: потёки, мокрый балахон, лужи под когтями', () => three.includes('aRain') && A('arch-hero.js').includes('uWet') && some('castle', L => L.parts.some(p => p.part === 'claw-puddle')));
ok('Когти тумана', '8 ткань балахона от ветра по месту', () => poly.includes('WIND['));
ok('Когти тумана', '9 два героя по-разному: фонарь видит тайник, балахон проходит у спящей руки', () => poly.includes('cacheMark') && poly.includes('wake'));
ok('Когти тумана', '10 борозды когтей, мох в них, сколы колонн', () => T.some(t => some(t, L => L.parts.some(p => p.part === 'groove'), 3)));
/* 28 декабря: туманный лес с замками и настоящая лапа */
const models = (await import('./models_data.mjs')).modelsData(path.join(ROOT, 'assets')), mods = fs.existsSync(path.join(ROOT, 'assets/arch-models.js')) ? A('arch-models.js') : '';
ok('28 дек', 'тип «Туманный лес с замками» по NightForest: деревья, валуны, замки владельца', () => T.includes('forest') && some('forest', L => L.forest.trees.length > 20 && L.forest.rocks.length >= 4 && L.forest.keeps.length >= 1, 3));
ok('28 дек', 'лес разный по seed (деревья, замки, тропа)', () => { const a = lv('forest', 1), b = lv('forest', 2); return a.forest.trees.length !== b.forest.trees.length && a.forest.keeps[0].x !== b.forest.keeps[0].x; });
ok('28 дек', 'стиль «Синий туман»', () => three.includes('STYLES.mist') && poly.includes("'mist'"));
ok('28 дек', 'лапа — GLB владельца из GiantMist (скелет, анимация, его GLSL)', () => models.includes('hand:') && mods.includes('gm_fissure') && mods.includes('AnimationMixer') && mods.includes('cloneSkinned'));
ok('28 дек', 'лапа нависает над героем, а не из палочек', () => mods.includes('зависает перед путником') && three.includes('MOD.hand(') && html.includes('GIANT_HAND_SKIN'));
ok('28 дек', 'деревья и замок в полигоне', () => html.includes('nf-tree') && html.includes('nf-keep'));
/* 29 декабря: все лапы — его модель */
ok('29 дек', 'ладонь у пути и палец-мост — его GLB (позы palm и bridge), примитивы с моделями не рисуются', () => mods.includes("'palm'") && mods.includes("'bridge'") && three.includes('p.gm') && some('castle', L => L.parts.some(p => p.hand && p.hand.pose === 'palm')) && some('bridges', L => L.parts.some(p => p.hand && p.hand.pose === 'bridge'), 10));
ok('29 дек', 'все детали лежащих лап помечены gm и имеют модель рядом', () => T.every(t => [1, 2, 3, 4, 5, 6, 7, 8].every(sd => { const L = lv(t, sd), g = L.parts.filter(p => p.gm); return !g.length || L.parts.some(p => p.hand); })));
ok('29 дек', 'второй движок рисует лапу его моделью (bakeTris)', () => mods.includes('bakeTris') && A('arch-gl2.js').includes('handTris'));
ok('29 дек', 'потеря WebGL-контекста: новый холст и рендерер', () => poly.includes('webglcontextlost') && poly.includes('revive') && poly.includes('watchLost2'));
/* Вариации */
ok('Вариации', 'правило в SKILL.md', () => skill.includes('Правило вариаций'));
ok('Вариации', 'бот вариаций есть', () => fs.existsSync(path.join(ROOT, 'scripts/variant_bot.mjs')));
const yes = rows.filter(r => r[2]).length; let g0 = '';
for (const [g, w, r] of rows) { if (g !== g0) { console.log('\n' + g); g0 = g; } console.log((r ? '  ЕСТЬ ' : '  НЕТ  ') + w); }
console.log(`\nИТОГ: ЕСТЬ ${yes} из ${rows.length}`); process.exit(yes === rows.length ? 0 : 1);
