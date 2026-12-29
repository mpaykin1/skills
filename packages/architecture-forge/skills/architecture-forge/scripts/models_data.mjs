// Модели владельца → текст ArchModelData (base64 GLB) для встраивания в страницу. Файлы лежат в assets/models/.
// В игре: node scripts/models_data.mjs > models-data.js и подключить до arch-models.js. Полигон делает это сам при сборке.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const MAP = { hand: 'giant-hand.glb', handLo: 'giant-hand-lo.glb', trees: 'nightforest-trees.glb', stone: 'nightforest-stone.glb' };
export function modelsData(A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets')) {
  const D = path.join(A, 'models'); if (!fs.existsSync(path.join(D, MAP.hand))) return '';
  return '/* Модели владельца, сжатые gltfpack (meshopt + квантование): лапа из GiantMist_v42 (его GLB с анимацией GIANT_REACH_BREATHE), деревья, валуны и крепость из NightForest_v9. Пересобрать: scripts/pack_models.sh */\nvar ArchModelData = {\n'
    + Object.entries(MAP).map(([k, f]) => `  ${k}: '${fs.readFileSync(path.join(D, f)).toString('base64')}'`).join(',\n') + '\n};\n';
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) process.stdout.write(modelsData(process.argv[2]));
