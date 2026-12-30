import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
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
import {installRoofFabric,batchRoofFabric} from './roof-fabric.mjs';

import {installTramWeatheredEnamel} from './tram-weathered-enamel.mjs';

import {installCityFacadeRelief} from './city-facade-relief-r17.mjs';

import {installSolVegetation} from './sol-vegetation.mjs';

import {installForgedClock} from './clock-forged-relief.mjs';

import {makeWaterReflectionSources} from './sol-water-reflection.mjs';

import {createKioskStudy} from './kiosk-study.mjs';
import {guardK4WetSource,bindK4SolReceivers} from './kiosk-r18-transfer-guard.mjs';
import {bindKioskR2Reflection,bindKioskR2Visibility} from './kiosk-water-r2-adapter.mjs';
import {KIOSK_R2_VISIBILITY} from './kiosk-r2-visibility-cache.mjs';

import {installIntradosDepthSource} from './intrados-depth-source.mjs';
import {installCapitalProfiles} from './capital-profile-source.mjs';
import {installQuayRemnants} from './quay-remnants-source.mjs';
import {installCorniceSeat} from './cornice-seat-source.mjs';

import {installTramGuideC24} from './tram-guide-c24.mjs';

import {installTramInteriorMountC25} from './tram-interior-mounts-c25.mjs';

import {installCityPaneThickness} from './city-pane-thickness-source.mjs';
