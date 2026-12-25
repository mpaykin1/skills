// P18: bounded local optics on the real pre-existing hall cage fixtures.
// One already allocated shadow spot, actual geometry receiver, no extra global light or heat.
function tx18Budget(old,d){if(![old,d].every(Number.isFinite)||old<0||d<0)throw Error('invalid hall light budget');return Math.min(old,14+Math.min(9,d*3.1));}
function tx18Split(power,spill=.33){if(![power,spill].every(Number.isFinite)||power<0||spill<0||spill>1)throw Error('invalid hall light split');return{point:power*spill,spot:power*(1-spill),total:power};}
const HL18={enabled:true,shadowOn:true,active:null,lights:[],shadowUpdates:0,receivers:0,misses:0},hl18Receivers=new WeakMap();let hl18Last=null;
function hl18Hall(g){for(let p=g;p;p=p.parent)if(p.userData.lfHall)return p;return null;}
function hl18Anchor(l){return colLightAnchors.find(a=>!a.g.userData.gl9Fixture&&hl18Hall(a.g)&&deVisible(a.g)&&a.g.localToWorld(a.local.clone()).distanceToSquared(l.position)<1e-9);}
function hl18Receiver(a,source){let old=hl18Receivers.get(a.g);if(old&&old.source.distanceToSquared(source)<1e-10)return old.hit;let dir=V(0,-1,0).transformDirection(a.g.matrixWorld).normalize(),origin=source.clone().addScaledVector(dir,.16),ray=new T.Raycaster(origin,dir,.001,5.0),meshes=[],hall=hl18Hall(a.g);hall.updateWorldMatrix(true,true);
 hall.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position||o.material?.isShaderMaterial||o.material?.transparent)return;for(let q=o;q;q=q.parent)if(q===a.g)return;meshes.push(o);});
 let h=ray.intersectObjects(meshes,false)[0],hit=null;if(h){let name=h.object.userData.pickName||h.object.name||'Геометрия цеха';if(h.object.userData.partRanges){let r=h.object.userData.partRanges.find(x=>h.faceIndex*3<x[0]);if(r)name=r[1].name;}hit={p:h.point.clone(),distance:h.point.distanceTo(source),name,dir:dir.clone(),uuid:h.object.uuid};HL18.receivers++;}else HL18.misses++;hl18Receivers.set(a.g,{source:source.clone(),hit});return hit;}
function hl18Frame(t,focus){HL18.active=null;HL18.lights=[];if(!W.mode||!HL18.enabled){hl18Last=null;return;}let list=[];for(let [i,l] of colWork.entries()){if(l.intensity<=0)continue;let a=hl18Anchor(l);if(!a)continue;let p=a.g.localToWorld(a.local.clone()),hit=hl18Receiver(a,p),old=l.intensity,budget=tx18Budget(old,hit?.distance??2.8),dist=p.distanceToSquared(focus);list.push({i,l,a,p,hit,old,budget,dist});}
 let chosen=!GL9.active?list.filter(x=>x.hit&&x.dist<196).sort((a,b)=>a.dist-b.dist)[0]:null;
 for(let x of list){let chosenHere=x===chosen,split=chosenHere?tx18Split(x.budget):tx18Split(x.budget,1);x.l.intensity=split.point;if(colBounce[x.i])colBounce[x.i].intensity=0;HL18.lights.push({point:x.i,source:x.p.toArray(),old:x.old,budget:x.budget,split,receiver:x.hit?{name:x.hit.name,distance:x.hit.distance,point:x.hit.p.toArray()}:null});}
 if(!chosen){hl18Last=null;return;}
 let {a,p,hit,i,old,budget}=chosen,split=tx18Split(budget);gl9EnsureSpot();gl9Spot.visible=true;gl9Spot.position.copy(p);gl9Spot.target.position.copy(hit.p);gl9Spot.target.updateMatrixWorld(true);gl9Spot.color.setHex(a.c);gl9Spot.intensity=split.spot;gl9Spot.castShadow=HL18.shadowOn;
 if(HL18.shadowOn&&hl18Last!==a.g){gl9Spot.shadow.needsUpdate=true;HL18.shadowUpdates++;hl18Last=a.g;}
 // P9 must regenerate its original map if a different hall fixture owned the pool.
 gl9Last=null;HL18.active={point:i,source:p.toArray(),target:hit.p.toArray(),distance:hit.distance,receiver:hit.name,receiverUuid:hit.uuid,old,budget,split,fixture:a.g.uuid,shadow:HL18.shadowOn};
}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){let previous=gl9LightFrame;gl9LightFrame=function(t,focus){previous(t,focus);hl18Frame(t,focus);};}
window.__industrialHallLight={state:()=>({...HL18}),budget:tx18Budget,split:tx18Split,enable:v=>{HL18.enabled=!!v;hl18Last=null;},shadows:v=>{HL18.shadowOn=!!v;hl18Last=null;}};
