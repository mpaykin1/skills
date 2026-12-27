import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {buildHillCity} from './city-hill-source.mjs';
import {rng} from './surface-forge.mjs';
import {bakeDetail} from './material-detail-v2.mjs';
globalThis.THREE=T;
