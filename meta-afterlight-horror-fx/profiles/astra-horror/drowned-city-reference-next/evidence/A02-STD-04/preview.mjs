import * as T from '../fast-playgama/abyss/abyss-1505-lossless-exact/vendor/three/build/three.module.js';
import {mergeGeometries} from '../fast-playgama/abyss/abyss-1505-lossless-exact/vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import {createDetailedClock,compactClock,trueClockBounds,seatClockOnPlane,clockContact,clockProjectedMin} from './clock-master.mjs';
globalThis.THREE=T;
