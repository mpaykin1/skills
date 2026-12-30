import {rootNetwork,ROOT_LEVELS} from './src/ground/roots.js';
import {Rng} from './src/core/rng.js';
export const height=(x,z)=>.035*Math.sin(x*.8)*Math.cos(z*.64)+.025*Math.sin(z*1.6+x*.3);
export function fixture(seed=17){
 const r=new Rng('meta-ruin-forest:'+seed),plants=[
 {x:-1.24,z:.43,scale:1,yaw:0,genome:{height:2.08,genes:{rootCount:7,rootReach:1.07},palette:'Verdigris',world:{lit:1}},kind:'lantern'},
 {x:1.19,z:.45,scale:1,yaw:.8,genome:{height:2.28,genes:{rootCount:7,rootReach:1.17},palette:'Verdigris',world:{lit:1}},kind:'lantern'},
 {x:-2.18,z:.41,scale:1,yaw:1.7,genome:{height:1.53,genes:{rootCount:6,rootReach:1.03},palette:'Verdigris',world:{lit:1}},kind:'lantern'}
 ];
 const rocks=[{x:-.22,z:1.4,r:.35,h:.18},{x:.21,z:-1.04,r:.32,h:.16},{x:1.20,z:1.58,r:.26,h:.13}].map(k=>({...k,y:height(k.x,k.z)}));
 const terrain={height,rocks};
 return {seed,plants,rocks,terrain,rng:r,network:rootNetwork(plants,terrain,{seed,most:8,step:.075,reach:1,speed:2.4,nodes:10000})};
}
export {ROOT_LEVELS};
