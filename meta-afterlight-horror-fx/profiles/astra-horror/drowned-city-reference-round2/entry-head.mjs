import * as T from '../monster-atlas-owner-source/qa/three/build/three.module.js';
import {mergeGeometries} from '../monster-atlas-owner-source/qa/three/examples/jsm/utils/BufferGeometryUtils.js';
import {Reflector} from '../monster-atlas-owner-source/qa/three/examples/jsm/objects/Reflector.js';
import {makeRegion,tiles,extractPlate,topology,rng} from './surface-forge.mjs';
import {bakeDetail,makeDetailMaterial} from './material-detail-v2.mjs';
import {dressTram,dressClock,dressKiosk} from './prop-weathering.mjs';
import {buildCityArchitecture} from './architecture-reference.mjs';
globalThis.THREE=T;
