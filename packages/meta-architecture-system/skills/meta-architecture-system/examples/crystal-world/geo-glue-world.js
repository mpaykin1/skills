// Worker kitchen of the crystal world: one piece per request, built off the main thread.
// node -> terrace on crystal cliffs (WorldElements) ; edge or landmark -> approved palace/bridge through the
// crystal-deer glue (segmentKit: levels, ramps, tiers, variety guard) ; then Z-GUARD, micro-glow points,
// material tags, Int16 pack and a bounding box for frustum culling. Needs ArchSys, CrystalElements,
// WorldElements and the crystal-deer glue (buildSegment) loaded before it.
function bounds(buf){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<buf.length;i+=4)for(let k=0;k<3;k++){const v=buf[i+k]/512;if(v<a[k])a[k]=v;if(v>b[k])b[k]=v}return a.concat(b)}
function buildPiece(d){const t0=Date.now(),A=ArchSys;let r;
  if(d.kind==='node'){const kit=A.createKit(),side=WorldElements.buildTerrace(d.t,kit);
    const z=A.zguard(kit,{eps:.012,snap:512}),glow=A.glowPoints(kit,{seed:(d.num%997)*.618,rate:.022,lift:.04,kinds:[0,2,3,5]}),panels=A.materialTags(kit,{from:1,to:4,thin:.7});
    r=A.pack(kit);r.glow=A.packPoints(glow);r.gn=glow.length/4;r.z=z;r.panels=panels;r.props=side.props;r.falls=side.falls}
  else{r=buildSegment(Object.assign({},d,{id:d.num}));r.props=new Float32Array(0);r.falls=new Float32Array(0)}
  r.bb=bounds(r.buf);r.key=d.key;r.ms=Date.now()-t0;return r}
if(typeof self!=='undefined'&&typeof window==='undefined'&&typeof module==='undefined'){self.onmessage=e=>{const r=buildPiece(e.data);self.postMessage(r,[r.buf.buffer,r.glow.buffer,r.props.buffer,r.falls.buffer])}}
if(typeof module!=='undefined')module.exports={buildPiece,bounds};
