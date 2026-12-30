import {inspectLocalGLB,loadOwnerGLB} from './owner-bridge.mjs';
import {chitinR1Profile} from './chitin-profile.mjs';
const speeds={base:1,head:.92,tank:.72,stalker:1.20,spined:.95};
/** R2 exact author metadata verification, no geometry reconstruction. */
export async function loadChitinR2(bytes,{count,variant,expectedSHA256}){
  if(!speeds[variant]||!(count===4||count===6)||!expectedSHA256)throw Error('R2 explicit source required');
  const {json}=inspectLocalGLB(bytes),root=json.nodes[json.scenes[json.scene??0].nodes[0]],x=root.extras,v=speeds[variant],eps=1e-9;
  if(x.source!=='ChitinMonster-v1'||x.legCount!==count||x.variant!==variant||
    Math.abs(x.walkSpeed-.22*v*v/1.22)>eps||Math.abs(x.runSpeed-.32*v*v/.62)>eps||
    x.attackContactWindow?.[0]!==.5704||x.attackContactWindow?.[1]!==.6944)
    throw Error('R2 metadata mismatch');
  const pr=chitinR1Profile(count);
  const asset=await loadOwnerGLB(bytes,{...pr,id:'chitin-'+count+'-'+variant+'-r2',expectedSHA256,cycleDistance:{walk:.22*v,run:.32*v},attackWindow:x.attackContactWindow.slice()});
  if(Math.abs(asset.clips.get('attack')?.duration-1.24)>1e-6||Math.abs(asset.clips.get('walk')?.duration-1.22/v)>1e-6||Math.abs(asset.clips.get('run')?.duration-.62/v)>1e-6||asset.skins!==count||asset.bones!==count*3)
    throw Error('R2 clip and skeleton mismatch');
  return asset;
}
