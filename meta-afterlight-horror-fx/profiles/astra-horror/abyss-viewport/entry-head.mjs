import * as T from '../monster-atlas-owner-source/qa/three/build/three.module.js';
import {Reflector} from '../monster-atlas-owner-source/qa/three/examples/jsm/objects/Reflector.js';
import {mergeGeometries} from '../monster-atlas-owner-source/qa/three/examples/jsm/utils/BufferGeometryUtils.js';
import {bakeDetail,makeDetailMaterial} from './material-detail-v2.mjs';
import {makeRegion,tiles,extractPlate,topology,rng} from './surface-forge.mjs';
import {viewport,makeGlass,ringGeometry} from './viewport.mjs';
import {attachAbyssArmor} from './armor.mjs';
globalThis.THREE=T;
