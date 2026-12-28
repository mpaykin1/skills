import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {Reflector} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/objects/Reflector.js';
import {makeRegion,tiles,extractPlate,topology,rng} from './surface-forge.mjs';
import {bakeDetail,makeDetailMaterial} from './material-detail-v2.mjs';
import {dressTram,dressClock,dressKiosk} from './prop-weathering.mjs';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {createFloodWater} from './water-optics.mjs';
globalThis.THREE=T;
