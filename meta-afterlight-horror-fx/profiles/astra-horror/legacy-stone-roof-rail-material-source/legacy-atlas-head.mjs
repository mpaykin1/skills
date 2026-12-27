import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {bakeDetail} from './material-detail-v2.mjs';
import {buildLegacyFixture} from './legacy-fixture-source.mjs';
import {applyLegacyMaterialSource,legacyTargetGroups,LEGACY_ROLES} from './legacy-material-std08.mjs';
globalThis.THREE=T;
