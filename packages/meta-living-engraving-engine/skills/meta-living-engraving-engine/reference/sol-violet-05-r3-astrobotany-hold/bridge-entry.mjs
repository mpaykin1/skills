import {applyRepair} from './bridge.mjs';
const gen=VioletForest.generate;
VioletForest.generate=(seed,donors)=>{const world=gen(seed,donors);globalThis.VioletR3Repair=applyRepair(world,seed);return world;};
