// S12: a close corridor pass, a horizon reveal, then a foreground wreck wipe.
const S12_MODE=21;
const S12_DURATION=10.4;
let s12U=0,s12Reveal=0,s12Rush=0,s12Fleet=[];
let s12Meshes={};
const s12FleetPose=new Float32Array(7);
const s12Mix=(a,b,u)=>a+(b-a)*u;
function setShotS12(now){
 s12U=((now%S12_DURATION)+S12_DURATION)%S12_DURATION;
 const reveal=ease((s12U-3.02)/.99),reset=ease((s12U-8.88)/1.37);
 s12Reveal=reveal*(1-reset);
 s12Rush=ease(s12U/3.72);
 const drift=Math.sin(s12U/S12_DURATION*6.2831853);
 shotPass=s12Reveal;
 shotRoll=.15-.52*s12Reveal+.059*drift;
 shotDeck=.97-1.11*s12Reveal;
 shotX=.075-.245*s12Reveal+.035*drift;
 shotY=-.12+.17*s12Reveal;
 shotCZ=1.0-.075*drift;
}
function s12Prepare(){
 const entries=[['rib',buildS12NearRib],['wreck',buildS12FinalWreck],
   ['chip0',h=>buildS12HeroDebris(0,h)],['chip1',h=>buildS12HeroDebris(1,h)],['chip2',h=>buildS12HeroDebris(2,h)]];
 s12Meshes={};
 for(const [id,mk] of entries)s12Meshes[id]=[true,false].map(h=>{const v=mk(h);if(!(v instanceof Float32Array)||v.length<21||v.length%21)throw Error(id+' mesh invalid');return extraUpload(v);});
 s12Fleet=typeof setupS12Fleet==='function'?setupS12Fleet():[];
}
function s12FleetMesh(index){return s12Fleet.choose?s12Fleet.choose(s12FleetPose):(s12Fleet[index]||hullLevels[1]);}
function s12Hero(u,P,set){
 const rush=s12Rush,reset=ease((s12U-8.65)/1.69),bank=rush*(1-reset);
 const x=.02+.58*rush-.23*s12Reveal;
 const y=.02+.32*rush+.13*s12Reveal;
 const z=8.6+34*rush+19*s12Reveal;
 set(u,x*(1-reset)+.02*reset,y*(1-reset)+.02*reset,
   z*(1-reset)+8.6*reset,P?.87:1.04,.27+.20*bank,.88+.46*bank,-.47+.52*bank,.86);
}
function s12Near(P,prep,set,mesh){
 prep(hullProgram,hullU);
 const q=s12U,u=hullU;
 // Camera passes the tall side plate on its right. Light picks out the torn ribs against clouds.
 if(q<3.4||q>9.72){
  const t0=q>9.72?q-S12_DURATION:q,p=ease((t0-.80)/2.02),close=ease(t0/.69);
  const rear=1-ease((t0+.68)/.68);
  gl.uniform3f(u.tint,.82,.99,1.16);
  set(u,(P?.70:.65)+1.26*p+1.12*rear-.04*close,(P?-.07:-.13)+.17*p,10.35-2.85*close,P?2.45:3.48,
    .20+.26*p,-.23+.62*p,.21-.26*p,1.23);
  mesh(s12Meshes.rib[scale<.61?1:0]);
 }
 // Dense, heavy silhouette crawls up from lower-right during the horizon reveal.
 const a=(P?EXTRAS_PORT:EXTRAS_LAND)[8],w=t*(.11+8*.023)+8*1.173;
 const rise=ease((q-3.71)/3.9)*(1-ease((q-8.55)/1.63));
 gl.uniform3f(u.tint,.87-.15*rise,.97-.13*rise,1.08-.12*rise);
 set(u,s12Mix(a[0]+Math.sin(w)*.048,P?.80:.98,rise),s12Mix(a[1]+Math.cos(w*.73)*.065,P?-.78:-.78,rise),
  s12Mix(a[2]+Math.sin(w*.4)*.35,8.7,rise),s12Mix(a[3],P?3.92:5.65,rise),
  s12Mix(.28+Math.sin(w)*.19,-.26,rise),s12Mix(.47+Math.sin(w*.86)*.20,.20,rise),
  s12Mix(a[4]+Math.cos(w)*.12,.57,rise),s12Mix(a[5],1.46,rise));
 const lod=scale<.67?1:0;mesh(extraAssets.S06[lod]);mesh(s12Meshes.wreck[lod]);
 // Three foil/beam archetypes reused and drawn only during their edge-to-edge crossing.
 s12Chip(P,set,mesh,0,.01,2.69,-1,-.42);
 s12Chip(P,set,mesh,1,2.79,2.12,1,.38);
 s12Chip(P,set,mesh,2,5.11,2.62,-1,.29);
 s12Chip(P,set,mesh,0,7.15,2.31,1,-.39);
 s12Chip(P,set,mesh,1,8.62,1.72,-1,.57);
}
function s12Chip(P,set,mesh,i,begin,span,dir,lane){
 const v=(s12U-begin)/span;
 if(v<0||v>=1)return;
 const nv=ease(v),x=dir*(1.62-3.23*nv),y=lane+dir*(.13-.52*nv),z=7.8+2.8*Math.abs(.5-v);
 gl.uniform3f(hullU.tint,.77,.97,1.17);
 set(hullU,x,y,z,P?.90:1.30,.24+nv*2.63,.52+i*.63+v*2.19,i*.71-v*4.5,1.12);
 mesh(s12Meshes['chip'+i][scale<.68?1:0]);
}
