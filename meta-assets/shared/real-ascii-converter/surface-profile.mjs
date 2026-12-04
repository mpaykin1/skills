import {waterfallProfile} from './waterfall.mjs';
// Explicit opt-in; do not guess the direction of an existing water mesh.
export function registerWaterfall(materials,options){if(!materials||typeof materials!=='object')throw new TypeError('Missing material dictionary');if(Object.hasOwn(materials,'waterfall'))throw new Error('Existing waterfall profile must be preserved');return {...materials,waterfall:waterfallProfile(options)};}
