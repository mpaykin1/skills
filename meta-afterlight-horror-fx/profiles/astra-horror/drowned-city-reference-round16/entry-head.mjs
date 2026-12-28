import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {Reflector} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/objects/Reflector.js';
import {makeRegion,tiles,extractPlate,topology,rng} from './surface-forge.mjs';
import {bakeDetail,makeDetailMaterial} from './material-detail-v2.mjs';
import {dressTram,dressClock,dressKiosk} from './prop-weathering.mjs';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {createFloodWater} from './water-optics.mjs';
globalThis.THREE=T;
import {refineTramSource,makeTramMaterials,R4_POSE as TRAM_R4_POSE} from './tram-module.mjs';
import {createDetailedKiosk,KIOSK_CONTRACT} from './kiosk-module.mjs';
import {visibleTree,compactAsset,auditAsset} from './asset-integration.mjs';
import {createDetailedClock,trueClockBounds,clockProjectedMin,compactClock,CLOCK_CONTRACT} from './clock-module.mjs';
import {groundClock,rectFootprint} from './clock-world-support.mjs';
import {applyLegacyMaterialSource,legacyTargetGroups,LEGACY_ROLES,generateLegacyMaps} from './legacy-material-std08.mjs';
import {createWetBounce} from './wet-bounce-source.mjs';
import {createRoofRain} from './roof-rain.mjs';
import {installHeightDepthFog} from './height-depth-fog.mjs';
import {installLocalSourceContrast} from './local-source-contrast.mjs';

import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';

import {createClockComposition,CLOCK_PLACEMENT,clockLocalIdentity} from './clock-composition.mjs';

import {installHangingCableSource} from './hanging-cable-source.mjs';

import {installTramWeatheredEnamel} from './tram-weathered-enamel.mjs';

import {installSolVegetation} from './sol-vegetation.mjs';

import {makeWaterReflectionSources} from './sol-water-reflection.mjs';
