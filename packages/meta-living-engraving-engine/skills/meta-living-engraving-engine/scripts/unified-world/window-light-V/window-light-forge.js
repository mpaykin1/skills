/* Original projected window light. Source aperture occlusion traced against actual meshes.
   No new receiver geometry, no external textures, no screen-space glow. */
(function(root){
'use strict';
const N=24,TILES=8,SIZE=N*TILES,ACTIVE=8;
const v3=(T,p)=>new T.Vector3(...p);
function partTriangles(T,g,p){
 const a=g.attributes.position.array,i=g.index?.array,t=[];
 for(let j=p.start*3;j<(p.start+p.count)*3;j+=3){let q=[];for(let k=0;k<3;k++){let x=i?i[j+k]:j+k;q.push(v3(T,a.slice(x*3,x*3+3)))}t.push(q)}
 return t;
}
function boxesOverlap(p,lo,hi){return p.lo.every((x,i)=>x<=hi[i]+1e-5&&p.hi[i]>=lo[i]-1e-5)}
function generate(T,m){
 const layer=m.windowLayer;
 if(!layer||!Array.isArray(layer.records)||!layer.geometry||!m.parts?.length)throw Error('real window and source layers required');
 let records=[];
 for(const r of layer.records){
  if(!r.warm)continue;
  const sourcePart=layer.parts.find(p=>p.id===r.id&&p.k==='windowLamp'),pane=layer.parts.find(p=>p.id===r.id&&p.k==='windowGlass');
  if(!sourcePart||!pane)throw Error('warm aperture no actual lamp/pane');
  const n=v3(T,r.normal).normalize(),u=new T.Vector3(n.z,0,-n.x),center=v3(T,r.center);
  let origin=v3(T,sourcePart.lo.map((x,i)=>(x+sourcePart.hi[i])*.5)),sourceKind='lantern',sourceFace=null;
  const half=sourcePart.hi.reduce((s,x,i)=>s+Math.abs(n.getComponent(i))*(x-sourcePart.lo[i])*.5,0);
  origin.addScaledVector(n,half+.003);
  // Existing warm rear wall is emissive geometry. Alternate actual lateral emitter samples
  // to model reflected/extended interior light; sample strictly on a verified native triangle.
  if(r.id%3!==0){const back=layer.parts.find(p=>p.id===r.id&&p.k==='windowInterior');if(!back)throw Error('no emissive rear wall');const sign=(r.id%2?1:-1),ts=partTriangles(T,layer.geometry.windowInterior,back),c=center;
   const scored=ts.map((tri,i)=>{let q=tri[0].clone().multiplyScalar(.18).addScaledVector(tri[1],.41).addScaledVector(tri[2],.41);let score=sign*q.clone().sub(c).dot(u)-.42*Math.abs(q.y-c.y);return {q,score,i,tri}}).sort((a,b)=>b.score-a.score);if(!scored.length)throw Error('no source triangles');let k=scored[0];origin=k.q.clone().addScaledVector(n,.003);sourceKind='emissive rear wall';sourceFace={partStart:back.start,face:k.i,barycentric:[.18,.41,.41],surface:k.q.toArray()};
  }
  const w=r.width*.5,h=r.height*.5,depth=center.clone().sub(origin).dot(n);
  if(!(depth>.05&&w>.025&&h>.02))throw Error('invalid aperture source');
  const bounds=[origin,...[-1,1].flatMap(i=>[-1,1].map(j=>center.clone().addScaledVector(u,w*i).add(new T.Vector3(0,h*j,0))))];
  const lo=[0,1,2].map(k=>Math.min(...bounds.map(v=>v.getComponent(k)))),hi=[0,1,2].map(k=>Math.max(...bounds.map(v=>v.getComponent(k))));
  let blockers=[];
  for(const p of m.parts){if(!boxesOverlap(p,lo,hi))continue;blockers.push({kind:p.kind,tri:partTriangles(T,m.geometry[p.m],p)})}
  for(const p of layer.parts){if(!boxesOverlap(p,lo,hi)||['windowGlass','windowLamp'].includes(p.k))continue;blockers.push({kind:p.k,tri:partTriangles(T,layer.geometry[p.k],p)})}
  const glass=partTriangles(T,layer.geometry.windowGlass,pane),ray=new T.Ray(),hit=new T.Vector3(),d=new T.Vector3(),target=new T.Vector3(),mask=new Uint8Array(N*N);
  let seen=0,clear=0,miss=0,counts={},rays=0,edgeSafety=[];
  const tri=new T.Triangle(),normal=new T.Vector3(),E=new T.Vector3(),CLOSE=new T.Vector3(),P=new T.Vector3();
  // Conservative sub-millimetric edge tolerance only on hard iron grilles.
  // Native float BVH can classify grazing rays near a true grate edge as occluded.
  // Never let such ambiguous rays leak light. Exact hits are preferred and marked separately.
  function first(ts,max,edgeMargin=0){let k=Infinity,edge=false;for(const t of ts){let dd=Infinity,via=false;if(ray.intersectTriangle(t[0],t[1],t[2],false,hit))dd=hit.distanceTo(origin);else if(edgeMargin){tri.set(...t);tri.getNormal(normal);let den=normal.dot(ray.direction);if(Math.abs(den)>1e-7){dd=normal.dot(E.subVectors(t[0],origin))/den;if(dd>0&&dd<max-1e-5){P.copy(origin).addScaledVector(ray.direction,dd);tri.closestPointToPoint(P,CLOSE);if(P.distanceTo(CLOSE)<=edgeMargin)via=true;else dd=Infinity}else dd=Infinity}}if(dd>0&&dd<k&&dd<max-1e-5){k=dd;edge=via}}return {k,edge}}

  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   target.copy(center).addScaledVector(u,((x+.5)/N*2-1)*w);target.y+=((y+.5)/N*2-1)*h;
   d.subVectors(target,origin);const len=d.length();ray.origin.copy(origin);ray.direction.copy(d).multiplyScalar(1/len);rays++;
   if(!Number.isFinite(first(glass,len).k)){miss++;continue}seen++;
   let best=Infinity,kind='',edge=false;for(let b of blockers){let q=first(b.tri,len,b.kind==='grates'?.00023:0);if(q.k<best){best=q.k;kind=b.kind;edge=q.edge}}
   if(Number.isFinite(best)){counts[kind]=(counts[kind]??0)+1;if(edge)edgeSafety.push(y*N+x);continue}
   const cos=Math.max(0,ray.direction.dot(n)),fres=.04+.96*Math.pow(1-cos,5);mask[y*N+x]=Math.round(255*.84*(1-fres));clear++;
  }
  // An entirely blocked lamp is physically dark. Do not invent light.
  records.push({id:r.id,center:center.toArray(),origin:origin.toArray(),normal:n.toArray(),w,h,depth,mask,seen,clear,miss,blocked:seen-clear,blockers:counts,rays,geometryBlockerParts:blockers.length,edgeSafety,sourceKind,sourceFace});
 }
 return records;
}
function create(T,raw=false,staticDepth={}){
 const channels=raw?4:1,data=new Uint8Array(SIZE*SIZE*channels);if(raw)for(let i=3;i<data.length;i+=4)data[i]=255;
 const tex=new T.DataTexture(data,SIZE,SIZE,raw?T.RGBAFormat:T.RedFormat,T.UnsignedByteType);tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.generateMipmaps=false;tex.unpackAlignment=1;tex.needsUpdate=true;
 const depthChannels=raw?4:2,depthData=new Uint8Array(SIZE*SIZE*depthChannels);depthData.fill(255);
 const depthTex=new T.DataTexture(depthData,SIZE,SIZE,raw?T.RGBAFormat:T.RGFormat,T.UnsignedByteType);depthTex.minFilter=depthTex.magFilter=T.NearestFilter;depthTex.wrapS=depthTex.wrapT=T.ClampToEdgeWrapping;depthTex.generateMipmaps=false;depthTex.unpackAlignment=1;depthTex.needsUpdate=true;
 const uniforms={uVLightDepth:{value:depthTex},uVLightTex:{value:tex},uVLightOrigin:{value:Array.from({length:ACTIVE},()=>new T.Vector4())},uVLightPlane:{value:Array.from({length:ACTIVE},()=>new T.Vector4())},uVLightAxis:{value:Array.from({length:ACTIVE},()=>new T.Vector4())},uVLightEnable:{value:1},uVLightRange:{value:new Float32Array(ACTIVE)}};
 let groups=new Map(),slots=0,selected=null,enabled=true,stats={atlasWidth:SIZE,atlasHeight:SIZE,byteLength:data.byteLength+depthData.byteLength,maskBytes:data.byteLength,depthBytes:depthData.byteLength,depthChannels,channels,activeMax:ACTIVE,buildings:{},generatedRays:0,selected:[],packed:!raw};
 function upload(r,slot,depth){let ix=slot%TILES*N,iy=Math.floor(slot/TILES)*N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let j=((iy+y)*SIZE+ix+x)*channels;data[j]=r.mask[y*N+x];if(raw){data[j+1]=data[j+2]=0;data[j+3]=255}let k=((iy+y)*SIZE+ix+x)*depthChannels,di=(y*N+x)*2;depthData[k]=depth?depth[di]:255;depthData[k+1]=depth?depth[di+1]:255;if(raw){depthData[k+2]=0;depthData[k+3]=255}}}
 function register(m,par,id,high=false){
  let g=groups.get(id);if(!g){g={id,par,low:null,high:null,slots:new Map()};groups.set(id,g)}
  let mode=high?'high':'low';let rec=g[mode];if(!rec){rec=generate(T,m);g[mode]=rec;stats.generatedRays+=rec.reduce((s,r)=>s+r.rays,0)}
  par.updateMatrixWorld(true);
  g.active=rec.map(r=>{let slot=g.slots.get(r.id);if(slot===undefined){slot=slots++;if(slot>=64)throw Error('light atlas overflow');g.slots.set(r.id,slot)}let scale=par.getWorldScale(new T.Vector3()).x,worldNormal=v3(T,r.normal).transformDirection(par.matrixWorld),source=par.localToWorld(v3(T,r.origin)),plane=par.localToWorld(v3(T,r.center)),range=Math.min(9,Math.max(2.8,scale*2.4)),sd=(high?staticDepth[id+'-high']?.[r.id]:null)??staticDepth[id]?.[r.id],compatible=sd&&source.distanceTo(v3(T,sd.worldSource))<.0001&&Math.abs(range-sd.range)<.0001&&[...r.origin,...r.center,...r.normal,r.w,r.h].every((x,i)=>Math.abs(x-[...sd.origin,...sd.center,...sd.normal,sd.w,sd.h][i])<1e-6),bytes=compatible?Uint8Array.from(atob(sd.data),c=>c.charCodeAt(0)):null;if(bytes&&bytes.length!==N*N*2)throw Error('static shadow depth size');upload(r,slot,bytes);return {...r,slot,source,plane,worldNormal,worldW:r.w*scale,worldH:r.h*scale,intensity:(.55+.36*Math.min(1,r.w*r.h/.14))*scale*scale,range,staticDepth:!!bytes}});
  stats.buildings[id]??={};stats.buildings[id][mode]=g.active.map(({mask,source,plane,worldNormal,...r})=>r);tex.needsUpdate=true;depthTex.needsUpdate=true;return rec;
 }
 function activate(camera,inspectId){
  let all=[...groups.values()].flatMap(g=>(g.active??[]).map(r=>({...r,family:g.id}))).filter(r=>r.clear>0&&(!inspectId||r.family===inspectId)&&(!selected||selected.family===r.family&&selected.id===r.id));
  all.sort((a,b)=>a.source.distanceToSquared(camera.position)-b.source.distanceToSquared(camera.position)||a.slot-b.slot);
  let chosen=all.slice(0,ACTIVE);stats.selected=chosen.map(r=>({family:r.family,id:r.id,slot:r.slot,source:r.source.toArray(),plane:r.plane.toArray(),normal:r.worldNormal.toArray(),range:r.range,worldW:r.worldW,worldH:r.worldH,clear:r.clear}));
  for(let i=0;i<ACTIVE;i++){let r=chosen[i];if(!r){uniforms.uVLightOrigin.value[i].set(0,0,0,0);uniforms.uVLightRange.value[i]=0;continue}uniforms.uVLightOrigin.value[i].set(...r.source.toArray(),r.intensity);uniforms.uVLightRange.value[i]=r.range;uniforms.uVLightPlane.value[i].set(...r.plane.toArray(),r.worldW);uniforms.uVLightAxis.value[i].set(r.worldNormal.x,r.worldNormal.z,r.worldH,r.slot)}
  uniforms.uVLightEnable.value=enabled?1:0;
 }
 function control(v,only=null){enabled=!!v;selected=only}
 function get(family,id){return groups.get(family)?.active?.find(r=>r.id===id)||null}
 function all(){return [...groups.values()].flatMap(g=>(g.active??[]).map(r=>({...r,family:g.id,mask:Array.from(r.mask),source:r.source.toArray(),plane:r.plane.toArray(),worldNormal:r.worldNormal.toArray()})))}
 return {uniforms,stats,register,activate,control,get,all};
}
root.VWINDOWLIGHT=Object.freeze({generate,create,N,TILES,SIZE,ACTIVE});if(typeof module!=='undefined')module.exports=root.VWINDOWLIGHT;
})(globalThis);
