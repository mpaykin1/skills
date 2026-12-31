/* Original additive horizontal connector art. Owner PBR material pointers, no external assets.
   No changes to frozen route/support/controller or source reference renderers. */
(function(g){
'use strict';
const EXTENT=1.42, TYPES=new Set(['vault','gallery','bridge']);
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(s){let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function addConnectorArt(T,e,base,{materials,addLights=true,deduplicate=true}={}){
 if(T.REVISION!=='160'||!TYPES.has(e.type)||!base?.group||!materials?.material||!materials?.applyBoxUV)throw Error('connector art requires actual r160 base + owner material adapter');
 const half=e.width/2,z0=e.landing+.04,z1=e.length-e.landing-.04,span=z1-z0;
 if(e.landing<1.55||e.rise!==0||span<5||half<1.4)throw Error('connector envelope incompatible');
 const random=rng(e.id+'/connector-art-r2'),range=(a,b)=>a+(b-a)*random(),root=new T.Group(),owned=[],items=[],batches=new Map(),lamps=[];
 root.name='META original '+e.type+' material detail R2';
 const matKeys=['stone','plaster','pipe','grille','wood','paint','slab'];
 const palette=new Map(matKeys.map(k=>[k,materials.material(k)]));
 const glow=palette.get('paint').clone();glow.name='New lantern: source-painted steel + donor amber emission';glow.emissive.setHex(12951646);glow.emissiveIntensity=.65;glow.roughness=.7;palette.set('lamp',glow);
 function add(geo,key,tag,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(!palette.has(key))throw Error('missing source role '+key);
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
  geo.applyMatrix4(m);geo.computeBoundingBox();const box=geo.boundingBox.clone();
  items.push({key,tag,box,triangles:(geo.index?.count||geo.attributes.position.count)/3});
  if(!batches.has(key))batches.set(key,[]);batches.get(key).push(geo);
 }
 function box(key,tag,x,y,z,w,h,d,rx=0,ry=0,rz=0){if(Math.min(w,h,d)<=0)throw Error('bad box dimension');const geo=new T.BoxGeometry(w,h,d);materials.applyBoxUV(geo,w,h,d);add(geo,key,tag,x,y,z,rx,ry,rz);}
 function prism(poly,depth){
  const shape=new T.Shape();shape.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)shape.lineTo(...poly[i]);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false,curveSegments:1});geo.translate(0,0,-depth/2);
  const uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/EXTENT,uv.getY(k)/EXTENT);return geo;
 }
 // Real nonuniform chipped silhouette, not a procedural decal on a flat box.
 function chipped(w,h,d){
  const X=w/2,Y=h/2,c=Math.min(w,h)*.17,rr=()=>range(c*.18,c);
  return prism([[-X+rr(),-Y], [X-rr(),-Y],[X,-Y+rr()],[X,Y-rr()],[X-rr(),Y],[-X+rr(),Y],[-X,Y-rr()],[-X,-Y+rr()]],d);
 }
 function chippedBlock(key,tag,x,y,z,w,h,d,ry=0,rz=0){add(chipped(w,h,d),key,tag,x,y,z,0,ry,rz);}
 function rod(key,tag,A,B,r,segments=8){
  const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),len=v.length();if(len<=0)throw Error('zero rod');
  const geo=new T.CylinderGeometry(r,r,len,segments,1,false),uv=geo.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*Math.PI*2*r/EXTENT,uv.getY(k)*len/EXTENT);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));const c=a.add(b).multiplyScalar(.5);add(geo,key,tag,c.x,c.y,c.z);
 }
 function sideMasonry(side,rows){
  const rowH=rows===2?.5:rows===4?.54:.45;
  for(let row=0;row<rows;row++){
   let cursor=z0+(row%2?.11:0),yi=.08+(row+.5)*rowH;
   while(cursor<z1-.12){
    const w=Math.min(range(.64,1.08),z1-cursor),depth=range(.092,.154),x=side*(half+.015+depth/2),key=(e.type==='gallery'&&row===1&&random()<.35)||random()<.18?'plaster':'stone';
    chippedBlock(key,'layered chipped masonry',x,yi,cursor+w/2,w-.024,rowH-.025,depth,Math.PI/2,range(-.007,.007));cursor+=w;
   }
  }
 }
 function roofWedge(a,b,r,R,len){
  // Polygonal annular wedge with narrow mortar seam and individually broken corners.
  const taper=range(.007,.021),alpha=a+taper,beta=b-taper,mid=(alpha+beta)/2;
  const v=(ang,rad)=>[Math.cos(ang)*rad,2.30+Math.sin(ang)*rad];
  return prism([v(alpha,r),v(mid,r-range(.004,.014)),v(beta,r),v(beta,R),v(mid,R+range(0,.014)),v(alpha,R)],len);
 }
 const lampCount=Math.min(3,Math.max(2,Math.floor(span/4.5)));
 function lamp(side,z,high=true){
  const x=side*(half+.10),y=high?2.55:1.40;
  chippedBlock('paint','lamp backing plate',x,y,z,.30,.36,.12,Math.PI/2);
  const innerX=side*(half-.02);rod('pipe','lamp bent mounting stem',[x,y,z],[innerX,y-.06,z],.034);
  box('paint','lantern body',innerX,y-.10,z,.20,.22,.19);
  box('lamp','warm aperture',innerX-side*.105,y-.10,z,.027,.145,.125);
  for(const dz of [-.085,.085])rod('grille','protective cage', [innerX-side*.123,y-.20,z+dz],[innerX-side*.123,y+.02,z+dz],.014,6);
  const lightPos=[innerX-side*.16,y-.13,z];if(addLights){
   const light=new T.PointLight(0xffb36b,e.type==='bridge'?4.5:7.5,6,2);light.name='Connector lantern (local, no shadow)';light.position.set(...lightPos);light.castShadow=false;root.add(light);lamps.push(light);
  }
 }
 if(e.type==='vault'){
  // Permanent backing and masonry cladding remain outside the conservative collision envelope.
  for(const side of [-1,1]){
   box('stone','vault wall core',side*(half+.31),1.15,(z0+z1)/2,.42,2.30,span);
   sideMasonry(side,4);
   box('stone','wall base course',side*(half+.03),.12,(z0+z1)/2,.16,.23,span);
   box('stone','spring course',side*(half+.10),2.21,(z0+z1)/2,.29,.19,span);
   for(let j=0;j<=Math.floor(span/1.6);j++){
    const z=z0+.25+j*(span-.5)/Math.max(1,Math.floor(span/1.6));
    box('plaster','recessed edge repair',side*(half+.018),1.73,z,.028,.29,range(.15,.42),0,0,range(-.018,.018));
   }
   const conduitX=side*(half+.03);
   rod('pipe','long wall conduit',[conduitX,2.08,z0+.09],[conduitX,2.08,z1-.09],.035);
   for(let j=0;j<Math.floor(span/.90);j++){const z=z0+.46+j*.90;if(z>z1-.25)break;box('grille','pipe bracket',conduitX,2.08,z,.16,.10,.075);}
  }
  // Continuous vaulted ceiling composed of actual staggered wedge blocks.
  const r=half+.035,R=half+.27;
  // Continuous backing shell closes the mortar gaps between visible wedges. It lies
  // behind the facing blocks, not in the walking envelope; this is layered masonry.
  const shell=[];
  for(let j=0;j<=20;j++){const a=j*Math.PI/20;shell.push([Math.cos(a)*(R-.045),2.30+Math.sin(a)*(R-.045)]);}
  for(let j=20;j>=0;j--){const a=j*Math.PI/20;shell.push([Math.cos(a)*(R+.075),2.30+Math.sin(a)*(R+.075)]);}
  add(prism(shell,span),'plaster','continuous vault mortar backing shell',0,0,(z0+z1)/2);
  for(let cursor=z0;cursor<z1-.10;){
   const d=Math.min(range(.87,1.22),z1-cursor);
   for(let k=0;k<10;k++){const a=k*Math.PI/10,b=(k+1)*Math.PI/10;
    const geo=roofWedge(a,b,r,R,d-.018);add(geo,k%5===3&&random()<.55?'plaster':'stone','individually chipped annular ceiling wedge',0,0,cursor+d/2);}
   cursor+=d;
  }
  // Accent keystones and longitudinal utility cables overhead, above head height.
  for(let j=0;j<=Math.floor(span/2.6);j++){const z=z0+.24+j*(span-.48)/Math.max(1,Math.floor(span/2.6));chippedBlock('stone','crown keystone',0,2.30+r-.055,z,.28,.145,.40,0,range(-.04,.04));}
  rod('pipe','high utility pipe',[-half*.50,2.30+r*.68,z0+.09],[-half*.50,2.30+r*.68,z1-.09],.040);
  for(let j=0;j<lampCount;j++)lamp(j%2?1:-1,z0+(j+.5)*span/lampCount,true);
 }else if(e.type==='gallery'){
  // Preserve open views through upper bays; only parapets and piers flank the passage.
  for(const side of [-1,1]){
   box('stone','gallery parapet core',side*(half+.21),.51,(z0+z1)/2,.30,1.02,span);
   sideMasonry(side,2);
   box('wood','worn parapet cap',side*(half+.16),1.07,(z0+z1)/2,.35,.12,span);
   const bays=Math.max(3,Math.floor(span/2.1));
   for(let j=0;j<=bays;j++){const z=z0+.24+j*(span-.48)/bays;
    box('stone','gallery pier core',side*(half+.19),2.02,z,.28,2.08,.30);
    chippedBlock('stone','pier pedestal',side*(half+.19),1.20,z,.40,.27,.45,Math.PI/2);
    chippedBlock('plaster','pier capital',side*(half+.20),3.01,z,.42,.30,.45,Math.PI/2);
   }
   box('wood','continuous timber head',side*(half+.10),3.18,(z0+z1)/2,.28,.24,span);
   rod('pipe','side utility pipe',[side*(half+.06),1.24,z0+.07],[side*(half+.06),1.24,z1-.07],.032);
  }
  for(let j=0;j<=Math.floor(span/1.25);j++){
   const z=z0+.18+j*(span-.36)/Math.max(1,Math.floor(span/1.25));
   chippedBlock('wood','irregular ceiling beam',0,3.27,z,e.width+.35,.20,.22,0,range(-.012,.012));
   for(const side of [-1,1])rod('grille','eave bracket',[side*(half+.17),2.80,z],[side*(half-.28),3.17,z],.041,7);
  }
  for(let j=0;j<lampCount;j++)lamp(j%2?1:-1,z0+(j+.5)*span/lampCount,true);
 }else {
  // Open bridge: structure beneath deck and narrow external lattice, absolutely no overhead roof/walls.
  for(const side of [-1,1]){
   const x=side*(half+.09),lower=side*(half-.04),bays=Math.max(4,Math.floor(span/1.65));
   box('grille','bridge edge reinforcing girder',x,-.37,(z0+z1)/2,.18,.28,span);
   box('pipe','underdeck stringer',lower,-.94,(z0+z1)/2,.18,.15,span);
   for(let j=0;j<bays;j++){
    const a=z0+.10+j*(span-.20)/bays,b=z0+.10+(j+1)*(span-.20)/bays;
    rod('grille','underdeck diagonal brace',[x,-.39,a],[lower,-.91,b],.058,7);
    rod('grille','underdeck upright brace',[x,-.36,a],[lower,-.91,a],.052,7);
    box('grille','rail anchor bracket',side*(half+.135),.12,a,.15,.24,.18);
   }
  }
  for(let j=0;j<=Math.floor(span/1.5);j++){
   const z=z0+.16+j*(span-.32)/Math.max(1,Math.floor(span/1.5));
   box('grille','underdeck crossbeam',0,-.49,z,e.width+.24,.18,.13);
  }
  for(let j=0;j<lampCount;j++)lamp(j%2?1:-1,z0+(j+.5)*span/lampCount,false);
 }
 const stats={type:e.type,parts:items.length,draws:0,lights:lamps.length,triangles:0,bytes:0,beforeDedupBytes:0,dedupEliminated:0,sourceMaterialKeys:[]};
 // Actual static geometries merged by shared source material key; no per-brick draw calls.
 for(const [key,list] of batches){
  let n=0,m=0;for(const geom of list){n+=geom.attributes.position.count;m+=geom.index?.count||geom.attributes.position.count;}
  const p=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2),idx=new Uint32Array(m);
  let off=0,j=0;for(const geom of list){p.set(geom.attributes.position.array,off*3);norm.set(geom.attributes.normal.array,off*3);uv.set(geom.attributes.uv.array,off*2);
   if(geom.index)for(const k of geom.index.array)idx[j++]=off+k;else for(let k=0;k<geom.attributes.position.count;k++)idx[j++]=off+k;off+=geom.attributes.position.count;geom.dispose();}
  const P=new Uint32Array(p.buffer),N=new Uint32Array(norm.buffer),U=new Uint32Array(uv.buffer),seen=new Map(),remap=new Uint32Array(n);let count=0;
  for(let v=0;v<n;v++){const h=[...P.subarray(v*3,v*3+3),...N.subarray(v*3,v*3+3),...U.subarray(v*2,v*2+2)].join(',');let to=deduplicate?seen.get(h):undefined;
   if(to===undefined){to=count++;if(deduplicate)seen.set(h,to);P.copyWithin(to*3,v*3,v*3+3);N.copyWithin(to*3,v*3,v*3+3);U.copyWithin(to*2,v*2,v*2+2);}remap[v]=to;}
  const I=count<=65535?new Uint16Array(m):new Uint32Array(m);for(let k=0;k<m;k++)I[k]=remap[idx[k]];
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(p.slice(0,count*3),3));geom.setAttribute('normal',new T.BufferAttribute(norm.slice(0,count*3),3));geom.setAttribute('uv',new T.BufferAttribute(uv.slice(0,count*2),2));geom.setIndex(new T.BufferAttribute(I,1));geom.computeBoundingBox();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,palette.get(key));mesh.name='connector-art:'+key;mesh.receiveShadow=true;root.add(mesh);owned.push(geom);stats.draws++;stats.triangles+=m/3;stats.beforeDedupBytes+=p.byteLength+norm.byteLength+uv.byteLength+idx.byteLength;stats.bytes+=Object.values(geom.attributes).reduce((s,a)=>s+a.array.byteLength,I.byteLength);stats.dedupEliminated+=n-count;stats.sourceMaterialKeys.push(key);
 }
 base.group.add(root);
 return {root,parts:items,stats,lamps,dispose(){root.removeFromParent();owned.forEach(geo=>geo.dispose());glow.dispose();}};
}
const api={addConnectorArt};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.META_CONNECTOR_ART_R2=api;
})(globalThis);
