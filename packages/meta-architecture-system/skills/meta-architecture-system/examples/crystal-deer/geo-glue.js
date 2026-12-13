// Worker kitchen of the crystal-deer route: element -> levels/tiers -> Z-GUARD -> micro-glow points -> Int16.
// Runs in a Web Worker (and in the page as a fallback, and in Node for tests). Needs ArchSys + CrystalElements.
const LV=3.0;// one level of the network, route units
function rotY(C,yaw,stride){if(!yaw)return;const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<C.length;i+=stride){const x=C[i],z=C[i+2];C[i]=x*c+z*s;C[i+2]=-x*s+z*c}}
// Variety guard (META INFINITE ARCHITECTURE rule): a new piece must differ from the last 3 of its family by
// Jaccard >= .13 of occupied cells 24x18x14 of the element itself; else the next offered variant (d.alt) is tried.
const RECENT={bridge:[],palace:[]},MIN_J=.13;
function pickElement(d,isBridge){const A=ArchSys,E=CrystalElements,fam=isBridge?'bridge':'palace',opts=[d.p].concat(d.alt||[]);let best=null;
  for(let i=0;i<opts.length;i++){const kit=A.createKit();(isBridge?E.buildBridge:E.buildPalace)(Object.assign({},opts[i]),kit);
    const f=A.fingerprint(kit).cells,dist=RECENT[fam].length?Math.min(...RECENT[fam].map(g=>A.jaccard(f,g))):1;
    if(!best||dist>best.dist)best={kit,f,dist,i};if(dist>=MIN_J)break}
  RECENT[fam].push(best.f);if(RECENT[fam].length>3)RECENT[fam].shift();return best}
function segmentKit(d){const A=ArchSys,isBridge=d.type==='bridge'||d.type==='sidebridge',pick=pickElement(d,isBridge),kit=pick.kit;
  const D=d.D,hIn=(d.Lin||0)*LV,hOut=(isBridge?(d.Lout||0):(d.Lin||0))*LV,half=isBridge?kit.half:d.half;
  // deck height along the walk: entry at local x=+half, exit at -half (the route runs toward -X)
  const deck=isBridge?(x=>D+hOut+(hIn-hOut)*A.sst(-.72*half,.72*half,x)):(()=>D+hIn);
  if(hIn!==hOut){// only long parts follow the slope vertex by vertex, so only they need finer edges
    const info=A.partInfo(kit),long=l=>{const o=info.outer[l];return info.bb[o*6+3]-info.bb[o*6]>=3};A.subdivide(kit,2.4,(a,b,c,k,l)=>long(l))}
  if(hIn||hOut||d.tier)A.deckRemap(kit,D,deck,{rigid:3,tier:d.tier||null});
  return {kit,deck,half,isBridge,variant:pick.i,dist:pick.dist};
}
function buildSegment(d){const t0=Date.now(),A=ArchSys;const {kit,half,variant,dist}=segmentKit(d);
  const z=A.zguard(kit,{eps:.012,snap:512});
  const glow=A.glowPoints(kit,{seed:(d.id%997)*.618,rate:.028,lift:.04});
  const panels=A.materialTags(kit,{from:1,to:4,thin:.7});
  rotY(kit.C,d.yaw||0,3);rotY(glow,d.yaw||0,4);
  const r=A.pack(kit);r.glow=A.packPoints(glow);r.gn=glow.length/4;r.z=z;r.panels=panels;r.half=half;r.variant=variant;r.dist=+dist.toFixed(3);r.ms=Date.now()-t0;r.id=d.id;return r}
if(typeof self!=='undefined'&&typeof window==='undefined'&&typeof module==='undefined'){self.onmessage=e=>{const r=buildSegment(e.data);self.postMessage(r,[r.buf.buffer,r.glow.buffer])}}
if(typeof module!=='undefined')module.exports={buildSegment,segmentKit,LV,RECENT};
