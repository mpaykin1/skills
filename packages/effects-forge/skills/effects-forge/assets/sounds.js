// Какая запись звучит у какого эффекта. Поля: references/ZVUK.md. Строка = «звучит как».
const GUNS = ['gun1', 'gun2', 'gun3', 'gun4'], BOOM = ['boom1', 'boom2'], DEEP = ['boom2', 'boom3'];
// кирпичики: одна и та же запись с разным местом, высотой и фильтром
const crack = (v, o) => ({ s: 'bite', from: [.18, .6], dur: [.05, .13], r: [.7, 1.2], v, in: .004, out: .05, ...o }); // хруст, треск углей
const hiss = (v, lp, o) => ({ s: 'thunder', from: [0, .35], dur: [.5, .8], r: [.6, .9], lp, v, in: .16, out: .3, ...o }); // пар, пыль, ветер
const bed = (v, lp, o) => ({ s: 'thunder', from: [0, .24], dur: [.42, .6], r: [.55, .85], lp, v, in: .18, out: .24, every: [.17, .26], ...o }); // непрерывный шум потока
const wet = (v, o) => ({ s: 'thunder', from: [0, .12], dur: [.2, .38], r: [.8, 1.2], glide: .55, lp: 1700, v: v * 1.5, in: .012, out: .2, ...o }); // плеск, шлепок жижи: короткий шум с падающей высотой
const drop = (v, o) => ({ s: 'bubble', from: [.05, .5], dur: [.05, .11], r: [.7, 1.25], glide: 1.7, v, in: .012, out: .05, ...o });
const ting = (v, o) => ({ s: 'clink', r: [.42, .62], v, ...o });
const zap = (v, o) => ({ s: 'glitch', r: [.7, 1.35], dur: [.04, .12], lp: 3200, v, out: .04, ...o });

export const SOUNDS = {
  // ===== ПАДЕНИЯ ОБЛОМКОВ: играют сами в миг удара о землю =====
  land_plate: { hit: [{ s: 'wreck', from: [.3, 1.4], dur: [.14, .26], r: [1.4, 1.9], v: .5, out: .14 }, { s: 'hurt', v: .5, r: [1, 1.3] }] },
  land_rock: { hit: [{ s: 'hurt', v: .8, r: [.75, 1.05] }, crack(.4, { r: [.5, .8] })] },
  land_glass: { hit: [ting(.24, { dur: [.1, .22], out: .1 })] },
  land_plank: { hit: [crack(.8, { r: [.6, .85], from: [0, .1], dur: [.12, .2] }), { s: 'hurt', v: .4, r: [1.1, 1.4] }] },
  land_shell: { hit: [ting(.3, { r: [.5, .68], dur: [.12, .24], out: .1 })] },
  land_wheel: { hit: [{ s: 'hurt', v: 1.3, r: [.6, .75] }, { s: 'boom1', v: .3, r: [1.2, 1.4], lp: 900 }] },
  // ===== ЖИЗНЬ СЦЕНЫ: запускать через snd.loop / snd.play =====
  motor: { grain: [{ s: 'motor', from: [0, 1], dur: [.55, .7], r: [.92, 1], v: .6, in: .22, out: .24, every: [.28, .34] }, bed(.22, 700, { r: [.5, .6] })] },
  roll: { byspeed: 1, grain: [bed(.5, 900, { hp: 160, r: [.6, .8] })] },
  wind: { flat: 1, grain: [bed(.42, 700, { r: [.36, .5], every: [.24, .4], dur: [.5, .8] }), bed(.2, 1900, { hp: 500, r: [.7, 1], every: [.5, 1.6], dur: [.6, .9], in: .3, out: .4 })] },
  farThunder: { flat: 1, gate: 6, hit: [{ s: 'thunder', r: [.4, .5], lp: 480, v: 1, in: .08, out: 1.2 }, { s: 'boom3', r: [.5, .6], v: .4, at: .15 }] },
  turret: { gate: .3, hit: [{ s: 'wreck', from: [1.2, 1.8], dur: [.3, .4], r: [1.3, 1.5], v: .5, in: .06, out: .16 }, ting(.12, { r: [.42, .5], at: .32, dur: .1 })] },
  click: { flat: 1, gate: .05, hit: [ting(.22, { r: [.5, .56], dur: .09, out: .06 })] },

  softPuff: { hit: [hiss(.5, 900)] },
  // ===== ВЫСТРЕЛЫ: четыре винтовки по кругу, как в пилоте =====
  muzzle: { gate: .085, hit: [{ s: GUNS, v: 1.1, r: [.95, 1.1] }] },
  tracer: { gate: .085, hit: [{ s: GUNS, v: 1, r: [1.02, 1.16] }] },
  spiral: { gate: .12, hit: [{ s: 'heavy', v: .5, r: [1.1, 1.25] }, hiss(.75, 1500, { r: [.9, 1.2], dur: [.7, .9], in: .05, out: .5, glide: .6 })] },
  electric: { gate: .15, hit: [{ s: ['gun1', 'gun4'], v: .2, r: [1.2, 1.4], hp: 500 }, zap(.9, { n: 5, step: [.04, .08] }), { s: 'energy', v: .3, r: [.95, 1.1], dur: .38, in: .02, out: .25 }] },
  shockSpark: { gate: .12, hit: [zap(.55, { n: 3, step: [.03, .07] })] },
  incendiary: { hit: [{ s: 'heavy', v: .3, r: [1, 1.15] }, { s: BOOM, v: .55, r: [1.08, 1.2] }, hiss(.7, 1300, { in: .05, dur: [.7, .9] }), crack(.4, { n: 4, step: [.07, .16], at: .15 })] },
  ricochet: { gate: .12, hit: [{ s: ['gun3', 'gun1'], v: .22, r: [1.15, 1.35], dur: .2 }, ting(.24, { r: [.55, .72], glide: .72, dur: .42, out: .3 })] },
  cluster: { hit: [{ s: 'heavy', v: .5, r: [.95, 1.1] }, { s: BOOM, v: .35, r: [1.1, 1.25], at: .02 }] },
  smallBlast: { gate: .09, hit: [{ s: BOOM, v: .55, r: [1, 1.16] }, { s: 'heavy', v: .62, r: [.8, .95] }] },
  hotShell: { gate: .1, hit: [{ s: GUNS, v: .7, r: [.95, 1.08], n: 4, step: .09 }] },
  barrelSmoke: { gate: .5, hit: [hiss(.55, 1300, { dur: [.8, 1], r: [.55, .7] })] },
  fireRing: { hit: [hiss(.9, 1100, { in: .03, dur: [.6, .8], glide: 1.5 }), { s: 'boom1', v: .3, r: [1.15, 1.3] }] },
  flamethrower: { hit: [hiss(.8, 1500, { in: .03 })], grain: [bed(1.05, 950), bed(.5, 2600, { r: [.9, 1.2], every: [.2, .3] }), { s: 'boom3', from: [.15, .3], dur: [.25, .4], r: [.6, .8], v: .22, in: .08, out: .15, every: [.24, .4] }] },
  greenBlood: { gate: .12, hit: [{ s: 'hurt', v: .8, r: [.75, .95] }, wet(.45, { lp: 1500 }), drop(.18, { n: 3, step: [.07, .14], at: .2 })] },
  redBlood: { gate: .12, hit: [{ s: 'hurt', v: .85, r: [.95, 1.15] }, wet(.35, { lp: 1200, r: [.8, 1.1] })] },
  armorChunks: { hit: [{ s: 'heavy', v: .5, r: [.85, 1] }, { s: 'wreck', from: [.3, 1], dur: [.35, .5], r: [1.5, 1.9], v: .22, out: .3 }, ting(.24, { n: 3, step: [.12, .22], at: .4, r: [.4, .55], dur: .16 })] },
  stoneChips: { gate: .09, hit: [{ s: ['gun3', 'heavy'], v: .2, r: [.8, .95], lp: 2400 }, crack(.6, { n: 4, step: [.05, .13], at: .03 })] },
  mudImpact: { gate: .1, hit: [{ s: 'hurt', v: .8, r: [.6, .75] }, wet(.4, { r: [.6, .85], lp: 900 })] },
  metalHole: { hit: [{ s: ['gun2', 'heavy'], v: .32, r: [.9, 1.05] }, ting(.3, { r: [.36, .46], dur: .45, out: .35 }), hiss(.3, 2200, { at: .15, r: [1, 1.3], dur: [.8, 1] })] },
  leafCut: { gate: .12, hit: [hiss(.45, 2200, { in: .03, dur: [.25, .4], r: [1, 1.3] }), crack(.16, { n: 5, step: [.05, .13], r: [1.1, 1.5] })] },

  // ===== ВЗРЫВЫ: три артиллерийских записи и «массивный выстрел», как в пилоте =====
  explosion: { gate: .09, hit: [{ s: 'heavy', v: .5, r: [.7, .82] }, { s: 'massive', v: .85, r: [.86, .98] }, { s: 'boom3', v: .6, r: [.8, .92], at: .11 }, crack(.3, { n: 5, step: [.09, .22], at: .6 })] },
  shockwave: { hit: [{ s: 'heavy', v: .5, r: [.55, .65] }, { s: 'boom3', v: .8, r: [.62, .72] }, hiss(.95, 700, { in: .04, dur: [.8, 1], glide: .55 })] },
  mushroom: { hit: [hiss(.9, 1100, { in: .01, dur: [1, 1.2], r: [.45, .55], out: .7 }), { s: 'massive', v: .8, r: [.66, .76] }, { s: 'boom3', v: .75, r: [.6, .7], at: .14 }, { s: 'wreck', from: [.3, .6], dur: 2, r: [.6, .7], lp: 420, v: .42, in: .25, out: 1.2, at: .2 }] },
  burningDebris: { hit: [{ s: 'heavy', v: .3, r: [.8, .95] }, { s: BOOM, v: .6, r: [.95, 1.08] }, crack(.4, { n: 7, step: [.12, .26], at: .3 })] },
  flyingWheels: { hit: [{ s: 'heavy', v: .35, r: [.8, .9] }, { s: DEEP, v: .6, r: [.95, 1.1] }] },
  fuelTank: { hit: [{ s: 'heavy', v: .6, r: [.62, .72] }, { s: 'massive', v: 1, r: [.76, .86] }, { s: 'boom3', v: .8, r: [.7, .8], at: .13 }, { s: 'boom2', v: .5, r: [.75, .88], at: .3 }, { s: 'wreck', from: [.4, .8], dur: 1.6, r: [.8, .95], v: .28, in: .1, out: .9, at: .3 }] },
  secondary: { hit: [{ s: 'heavy', v: .45, r: [.95, 1.1] }] },
  groundFire: { grain: [bed(.5, 620), crack(.34, { every: [.09, .42] }), { s: 'boom3', from: [.2, .35], dur: [.2, .3], r: [.6, .8], v: .1, in: .08, out: .12, every: [.4, .9] }] },
  dustWave: { hit: [{ s: 'boom3', v: .55, r: [.75, .85] }, hiss(1, 620, { in: .08, dur: [1.1, 1.4], r: [.42, .5] }), crack(.16, { n: 6, step: [.08, .2], at: .3 })] },
  greenLiquid: { hit: [{ s: 'boom2', v: .4, r: [.9, 1] }, { s: 'hurt', v: .8, r: [.6, .7] }, wet(.7, { dur: [.6, .9], r: [.7, .9], lp: 1500 }), drop(.24, { n: 7, step: [.08, .2], at: .45 })] },
  crater: { hit: [{ s: 'heavy', v: .4, r: [.6, .7] }, { s: 'massive', v: .6, r: [.7, .8] }, { s: 'boom3', v: .6, r: [.72, .82], at: .08 }, crack(.42, { n: 8, step: [.09, .24], at: .5, r: [.5, .8] })] },
  soilChunks: { hit: [{ s: 'heavy', v: .28, r: [.6, .7] }, { s: 'boom2', v: .5, r: [.8, .92] }, crack(.22, { n: 4, step: [.1, .2], at: .5, r: [.5, .7] })] },
  electricExplosion: { hit: [{ s: 'heavy', v: .5, r: [.85, 1] }, { s: 'boom1', v: .6, r: [1.05, 1.18] }, zap(.8, { n: 9, step: [.03, .08] }), { s: 'energy', v: .4, r: [.7, .8], glide: .6, in: .02, out: .4 }] },
  arcOut: { gate: .06, hit: [zap(.4, { n: 2, step: .05 })] },
  spores: { hit: [hiss(.55, 900, { in: .1 }), ting(.13, { n: 5, step: [.16, .4], at: .2, r: [.42, .66], in: .03 })] },
  waterBlast: { hit: [wet(.9, { dur: [.7, .9], r: [.6, .7], lp: 2200 }), { s: 'boom3', v: .75, r: [.7, .8], lp: 700 }, { s: 'descend', v: .8, r: [.85, 1], at: .05, out: .5 }, drop(.2, { n: 7, step: [.09, .2], at: .9 })] },
  swampBlast: { hit: [{ s: 'heavy', v: .4, r: [.55, .65] }, { s: 'boom2', v: .6, r: [.72, .82] }, { s: 'hurt', v: .8, r: [.6, .7] }, wet(.75, { dur: [.8, 1.1], r: [.55, .7], lp: 900 }), drop(.3, { n: 8, step: [.1, .24], at: .5, r: [.45, .7] })] },
  ashCloud: { hit: [hiss(.9, 520, { in: .12, dur: [1.2, 1.5], r: [.38, .48], out: .7 }), { s: 'boom3', v: .28, r: [.6, .7], lp: 400 }] },
  cocoonBurst: { hit: [{ s: 'bite', v: .7, r: [.7, .85] }, { s: 'hurt', v: .6, r: [.65, .8] }, wet(.6, { lp: 1600, r: [.8, 1] }), drop(.2, { n: 4, step: [.1, .2], at: .35 })] },
  glassBurst: { hit: [{ s: 'heavy', v: .22, r: [1.15, 1.3], hp: 400 }, ting(.2, { n: 9, step: [.02, .09], r: [.4, .68], dur: [.12, .35], out: .1 }), crack(.35, { n: 4, step: [.03, .08], r: [1.2, 1.5] })] },
  woodBurst: { hit: [{ s: 'bite', v: .9, r: [.75, .95] }, { s: 'boom1', v: .3, r: [1.05, 1.2] }, crack(.45, { n: 5, step: [.06, .16], at: .15, r: [.6, .9] })] },
  soot: { hit: [hiss(.7, 800, { in: .2, dur: [1, 1.3], r: [.4, .5] })] },
  embers: { grain: [bed(.16, 480), crack(.22, { every: [.25, .9], r: [.9, 1.3] })] },
  scatterFire: { hit: [hiss(.6, 1000, { in: .03 }), crack(.42, { n: 9, step: [.05, .2] })] },

  // ===== ЕЗДА: громкость растёт со скоростью =====
  dustTrail: { byspeed: 1, grain: [bed(.42, 520), crack(.08, { every: [.1, .3], r: [.5, .8] })] },
  tireSmoke: { byspeed: 1, grain: [bed(.5, 1500, { hp: 380, r: [.7, .9] })] },
  skidMarks: { byspeed: 1, grain: [bed(.55, 1300, { hp: 420, r: [.6, .75] })] },
  mudRuts: { byspeed: 1, grain: [bed(.4, 480), wet(.22, { every: [.16, .34], r: [.5, .75], lp: 800, dur: [.2, .35] })] },
  bloodTracks: { byspeed: 1, grain: [bed(.26, 480), wet(.18, { every: [.2, .4], r: [.7, .9], lp: 900, dur: [.18, .3] })] },
  oilTrail: { byspeed: 1, grain: [bed(.22, 420), drop(.12, { every: [.3, .8], r: [.45, .7] })] },
  mudSplash: { byspeed: 1, grain: [bed(.4, 650), wet(.36, { every: [.12, .26], r: [.6, .9], lp: 1000, dur: [.2, .35] }), { s: 'hurt', v: .16, r: [.6, .9], every: [.3, .7] }] },
  waterFan: { byspeed: 1, grain: [bed(.62, 2300, { r: [.8, 1.05] }), wet(.36, { every: [.16, .3], r: [1.1, 1.5], lp: 3000 })] },
  gravel: { byspeed: 1, grain: [bed(.26, 700), crack(.36, { every: [.045, .13], r: [.7, 1.3], dur: [.04, .09] })] },
  rimSparks: { byspeed: 1, grain: [{ s: 'wreck', from: [.3, 1.6], dur: [.3, .45], r: [1.7, 2.1], v: .24, in: .12, out: .16, every: [.14, .22] }, bed(.42, 3000, { hp: 700, r: [.9, 1.2] })] },
  leavesTrail: { byspeed: 1, grain: [bed(.26, 1500, { hp: 300 }), crack(.13, { every: [.07, .2], r: [1.1, 1.6], dur: [.04, .08] })] },
  grassTrail: { byspeed: 1, grain: [bed(.36, 1200, { hp: 250 }), crack(.1, { every: [.12, .3], r: [.6, .9] })] },
  engineSmoke: { grain: [bed(.3, 700, { r: [.45, .6] }), { s: 'motor', from: [.1, 1], dur: [.12, .2], r: [.6, .75], v: .14, in: .04, out: .08, every: [.3, .7] }] },
  engineFire: { grain: [bed(.62, 800), crack(.36, { every: [.08, .3] }), { s: 'boom3', from: [.2, .35], dur: [.2, .35], r: [.55, .75], v: .15, in: .08, out: .15, every: [.3, .7] }] },
  brakeGlow: { byspeed: 1, grain: [bed(.3, 1700, { hp: 500, r: [.8, 1] }), { s: 'wreck', from: [.6, 1.8], dur: [.35, .5], r: [1.2, 1.4], v: .09, in: .15, out: .2, every: [.25, .4] }] },
  wake: { byspeed: 1, grain: [bed(.4, 1000), wet(.3, { every: [.2, .42], r: [.75, 1.1], lp: 1700 })] },
  runoff: { grain: [bed(.1, 1500), drop(.2, { every: [.09, .3], r: [.7, 1.35] })] },

  // ===== МИР И ДОРОГА =====
  groundCrack: { hit: [{ s: 'bite', v: .7, r: [.5, .6] }, { s: 'boom3', v: .45, r: [.6, .7], lp: 500 }, crack(.55, { n: 9, step: [.05, .17], r: [.45, .8] })] },
  roadCollapse: { hit: [{ s: 'massive', v: .5, r: [.6, .7], lp: 1500 }, { s: 'wreck', from: [.2, .5], dur: 2, r: [.75, .85], lp: 700, v: .45, in: .15, out: 1.1 }, crack(.5, { n: 10, step: [.08, .2], r: [.45, .75], at: .1 }), { s: 'hurt', v: .5, r: [.5, .7], n: 4, step: [.18, .34], at: .6 }] },
  iceCrack: { hit: [{ s: ['gun3', 'gun1'], v: .32, r: [.6, .7], lp: 2600 }, crack(.45, { n: 7, step: [.05, .16], r: [.9, 1.3] }), ting(.2, { n: 6, step: [.06, .18], at: .12, r: [.45, .66], dur: [.12, .3] })] },
  bubbles: { grain: [drop(.34, { every: [.14, .55], r: [.4, .8] }), wet(.12, { every: [.5, 1.3], r: [.5, .65], lp: 600 })] },
  fireflies: { grain: [ting(.12, { every: [.8, 2.4], r: [.4, .66], in: .05, out: .35 }), bed(.22, 900)] },
  fogFlow: { grain: [bed(.5, 620, { r: [.4, .55], every: [.24, .36] })] },
  dustDevil: { grain: [bed(.62, 620, { r: [.42, .7], glide: 1.3 }), crack(.08, { every: [.12, .4], r: [1, 1.5] })] },
  steam: { grain: [bed(.6, 3200, { hp: 700, r: [.9, 1.2] })] },
  equipmentSparks: { hit: [zap(.8, { n: 7, step: [.03, .13] }), { s: 'energy', v: .3, r: [.9, 1], dur: .4, in: .02, out: .3 }, crack(.25, { n: 4, step: [.06, .16], at: .15, r: [1.1, 1.5] })] },
  splashSmall: { gate: .12, hit: [wet(.6, { dur: [.35, .55] }), drop(.2, { n: 3, step: [.08, .16], at: .28 })] },
  growth: { hit: [wet(.45, { lp: 900, r: [.5, .65], dur: [.7, .9] }), drop(.26, { n: 6, step: [.1, .24], r: [.4, .65] }), ting(.09, { n: 3, step: [.25, .5], at: .5, in: .04 })] },
  heatHaze: { hit: [hiss(.8, 800, { in: .3, dur: [1.1, 1.4], r: [.36, .44], out: .7 })] },
};
