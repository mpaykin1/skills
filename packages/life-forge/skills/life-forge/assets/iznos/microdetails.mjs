import {dentedPanel,jointGrowth,debrisAtBreak,roofWear,surfaceHistory} from './environment-detail.mjs';
import {irregularStain,correlatedMotion,weatherResponse} from './living-wear.mjs';
import {brokenPatch,potholeLayers,swampLayers,roadShoulderOffset} from './road-surface.mjs';
// Only explicit, semantically matched adapters are counted as implemented.
export const detailGenerators=Object.freeze({
 'bent metal edges':dentedPanel,
 'rust streaks':o=>irregularStain({...o,kind:'rust'}),
 'exposed roots':jointGrowth,
 'rain gullies':o=>irregularStain({...o,kind:'runoff'}),
 'stones in cracks':debrisAtBreak,
 'peeling paint':o=>roofWear({...o,age:o.age??.7}),
 'crumbling shoulders':o=>brokenPatch({...o,wear:.38}),
 'eroded puddle edges':potholeLayers,
 'swamp bubbles':o=>({shore:swampLayers(o).water,phase:correlatedMotion({...o,type:'drip'})}),
 'swinging wires':o=>correlatedMotion({...o,type:'wire'}),
 'fluttering cloth':o=>correlatedMotion({...o,type:'cloth'}),
 'moving grass':o=>correlatedMotion({...o,type:'foliage'}),
 'dripping cracks':o=>correlatedMotion({...o,type:'drip'}),
 'surface runoff':o=>irregularStain({...o,kind:'runoff'}),
 'impact dents':dentedPanel,
 'concrete delamination':o=>roofWear({...o,age:o.age??.9}),
 'blistered rust':o=>surfaceHistory({...o,material:'metal'}),
 'sun fading':surfaceHistory,
 'repair patches':brokenPatch,
 'root-heaved asphalt':o=>({edge:brokenPatch(o),roots:jointGrowth(o)}),
 'variable tire ruts':o=>({bank:swampLayers(o).mud,wear:roadShoulderOffset(o.z??0,o.x??0,o.seed)}),
 'crooked frames':dentedPanel
});
export function generateMicrodetail(name,options){const fn=detailGenerators[name.toLowerCase()];if(!fn)throw Error(`No implemented generator: ${name}`);return fn(options);}
export {weatherResponse};
