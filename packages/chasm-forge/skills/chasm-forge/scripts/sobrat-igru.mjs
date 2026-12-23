// node scripts/sobrat-igru.mjs итог.html [папка_частей] [движок.js] — собирает целую игру из частей assets/igra и свежего движка
import fs from 'node:fs'; import path from 'node:path';
const A = path.resolve(import.meta.dirname, '../assets'), out = process.argv[2] || 'igra.html', D = process.argv[3] || A + '/igra', E = process.argv[4] || A + '/chasm-forge.min.js';
const HEAD = "/* Кузница пропастей. Внутри: delaunator, earcut (Mapbox, ISC); simplex-noise (Jonas Wagner), alea, poisson-disk-sampling (Kevin Chapelier), easystarjs (Bryce Neal), yuka (Yuka authors) — MIT; способы: Hydraulic-Erosion (Sebastian Lague), verlet-js, fullik — MIT */";
const lib = HEAD + '\n' + fs.readFileSync(E, 'utf8').trim().replace(/^"use strict";/, '').replace('var ChasmForge=', 'const ChasmForge=');
const parts = JSON.parse(fs.readFileSync(D + '/poryadok.json', 'utf8')).map(n => n === '03-DVIZHOK' ? lib : fs.readFileSync(D + '/' + n, 'utf8'));
fs.writeFileSync(out, parts.join('\n')); console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' КБ');
