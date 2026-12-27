import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {createTramAsset,makeTramMaterials,VARIANTS,R4_POSE} from './tram.mjs';
import {makeDetailMaterial} from './material-detail-v2.mjs';
globalThis.THREE=T;
