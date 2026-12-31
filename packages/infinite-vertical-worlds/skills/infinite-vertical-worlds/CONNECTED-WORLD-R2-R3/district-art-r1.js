/* Deterministic non-walkable exterior district for canonical META connector edges.
   Original architectural grammar, source owner material pointers; no source scene assets. */
(function(g){
'use strict';
const ARCH=['observatory','arcade','pressure','terrace'],AX=['x','y','z'],EXTENT=1.42,U64=(1n<<64n)-1n;
const key=t=>AX.map(k=>BigInt(t[k]).toString()).join(',');
function hash(s){let h=14695981039346656037n;for(const c of s)h=((h^BigInt(c.charCodeAt(0)))*1099511628211n)&U64;return h;}
function random(s){let n=Number(hash(s)&0xffffffffn)|0;return()=>{n=n+0x6d2b79f5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const range=(r,a,b)=>a+(b-a)*r(),choose=(r,a)=>a[Math.floor(r()*a.length)];
function tileProfile(t,seed){const k=key(t),r=random(seed+'/district/'+k);
 return Object.freeze({key:k,family:choose(r,ARCH),roof:Math.floor(r()*4),material:r()>.5?'stone':'plaster',silhouette:r()>.5?'broad':'spine',weather:r(),heightBias:range(r,.83,1.19),asymmetry:range(r,-.3,.3)});
}
function boundary(t,axis,sign,seed){
 if(!AX.includes(axis)||![1,-1].includes(sign))throw Error('invalid district neighbor');
 const next=Object.fromEntries(AX.map(k=>[k,BigInt(t[k])+(k===axis?BigInt(sign):0n)]));
 const a=sign===1?t:next,b=sign===1?next:t,id=key(a)+'/'+axis+'/'+seed;
 const r=random(id+'/boundary');return Object.freeze({id,a:key(a),b:key(b),axis,skyGap:range(r,2.5,3.3),fogColor:1649462,fogDensity:.034,motif:choose(r,ARCH)});
}
function plan(e){
 if(!['bridge','gallery'].includes(e.type)||!['x','z'].includes(e.axis)||!e.a||!e.b||e.rise!==0||typeof e.seed!=='string')throw Error('district requires real horizontal open connector');
 const seam=boundary(e.a,e.axis,1,e.seed);if(seam.id!==e.id||seam.b!==key(e.b))throw Error('not canonical edge');
 const a=tileProfile(e.a,e.seed),b=tileProfile(e.b,e.seed),half=e.width/2,z0=e.landing+.22,z1=e.length-e.landing-.22,span=z1-z0,r=random(e.id+'/district-v1'),p=[];
 for(const side of [-1,1])for(let tier=0;tier<3;tier++)for(let slot=0;slot<2;slot++){
  const owner=slot===0?a:b,inner=half+seam.skyGap+.45+[0,10,26][tier],w=range(r,[3.1,4.5,6.1][tier],[5.2,6.9,8.5][tier]),slotW=span/2,d=range(r,.72,.84)*slotW;
  const z=z0+(slot+.5)*slotW+range(r,-.045,.045)*slotW,centerX=side*(inner+w/2+range(r,.1,.7)),baseY=-[5.1,8.5,12][tier]-range(r,0,2.4);
  const h=range(r,[9.2,16,24][tier],[13.9,22,31][tier])*owner.heightBias;
  const family=tier===0?owner.family:choose(r,ARCH),roof=(owner.roof+tier+slot+Math.floor(r()*3))%4;
  p.push(Object.freeze({id:seam.id+'/'+side+'/'+tier+'/'+slot,owner:owner.key,side,tier,slot,x:centerX,z,w,d,h,baseY,family,roof,mat:owner.material,asym:owner.asymmetry,variant:Math.floor(r()*9)}));
 }
 return Object.freeze({id:seam.id,seed:e.seed,a,b,seam,width:e.width,length:e.length,z0,z1,structures:Object.freeze(p)});
}
function addDistrict(T,e,base,{materials,lod='near',deduplicate=true}={}){
 if(T.REVISION!=='160'||!base?.group||!materials?.material||!materials?.applyBoxUV||!['near','mid','far'].includes(lod))throw Error('district requires actual Three r160 + source material adapter');
 const P=plan(e),root=new T.Group();root.name='META exterior district '+P.id+' '+lod;
 const sourceKeys=['stone','plaster','grille','pipe','wood','paint','slab'],palette=new Map(sourceKeys.map(k=>[k,materials.material(k)]));
 const batches=new Map(),owned=[],parts=[],coreParts=[],gangways=[],nLOD={near:2,mid:1,far:0}[lod];
 function geoAdd(geo,mat,s,tag,x=0,y=0,z=0,rx=0,ry=0,rz=0,core=false){
  const M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));geo.applyMatrix4(M);geo.computeBoundingBox();
  const item={id:s.id,tag,mat,core,box:geo.boundingBox.clone(),triangles:(geo.index?.count||geo.attributes.position.count)/3};parts.push(item);if(core)coreParts.push({id:s.id,tag,mat,bounds:[...item.box.min.toArray(),...item.box.max.toArray()],triangles:item.triangles});
  if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);
 }
 function box(s,mat,tag,x,y,z,w,h,d,core=false,rx=0,ry=0,rz=0){const geo=new T.BoxGeometry(w,h,d);materials.applyBoxUV(geo,w,h,d);geoAdd(geo,mat,s,tag,x,y,z,rx,ry,rz,core);}
 function cylinder(s,mat,tag,x,y,z,r0,r1,h,segments=10,core=false){const g=new T.CylinderGeometry(r0,r1,h,segments,1,false),uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*Math.PI*2*Math.max(r0,r1)/EXTENT,uv.getY(j)*h/EXTENT);geoAdd(g,mat,s,tag,x,y,z,0,0,0,core);}
 function rod(s,mat,tag,A,B,r=.05,n=6){const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),len=d.length();
  const g=new T.CylinderGeometry(r,r,len,n,1,false),uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*Math.PI*2*r/EXTENT,uv.getY(j)*len/EXTENT);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const c=a.add(b).multiplyScalar(.5);geoAdd(g,mat,s,tag,c.x,c.y,c.z);}
 function arch(s,z,y,face,w,h){
  const r=w*.46,t=.10,depth=.16;
  for(let j=0;j<7;j++){
   const a=j*Math.PI/7,b=(j+1)*Math.PI/7,c=(a+b)/2,R=r+t;
   const poly=[[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(c)*r,Math.sin(c)*r],[Math.cos(b)*r,Math.sin(b)*r],[Math.cos(b)*R,Math.sin(b)*R],[Math.cos(a)*R,Math.sin(a)*R]],sh=new T.Shape();sh.moveTo(...poly[0]);for(let k=1;k<poly.length;k++)sh.lineTo(...poly[k]);sh.closePath();
   const g=new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:false});g.translate(0,0,-depth/2);const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,u.getX(k)/EXTENT,u.getY(k)/EXTENT);
   geoAdd(g,'stone',s,'open arch actual voussoir',face,y+h*.64,z,0,Math.PI/2);
  }
 }
 function detail(s,r,level,body){
  if(level<=0)return;
  const {x,z,w,d,baseY,h,side}=s,face=x-side*w*.46,facadeDepth=.08;
  const bays=Math.max(2,Math.floor(d/.8)),floors=level===2?Math.min(5,Math.max(2,Math.floor(h/2.6))):2;
  for(let row=0;row<floors;row++)for(let j=0;j<bays;j++){
   if(r()<.13)continue;const y=baseY+h*.24+row*h*.49/floors,zz=z+(j+.5-bays/2)*d*.76/bays,ww=range(r,.27,.43),hh=range(r,.46,.78);
   box(s,'paint','recessed dark facade panel',face,y,zz,facadeDepth,hh,ww);
   if(level===2){box(s,'stone','weathered sill',face-side*.065,y-hh/2,zz,.19,.09,ww+.17);box(s,'grille','upper window lintel',face-side*.055,y+hh/2,zz,.14,.065,ww+.10);}
  }
  for(let j=0;j<3;j++){const yy=baseY+h*[.18,.46,.74][j];box(s,s.mat,'facade banding',face,yy,z,.16,.09,d*.76);}
  if(level===2){
   rod(s,'pipe','facade downpipe',[face-side*.09,baseY+h*.15,z+d*.36],[face-side*.09,baseY+h*.84,z+d*.36],.065,8);
   for(let yy=baseY+h*.28;yy<baseY+h*.83;yy+=h*.16)box(s,'grille','downpipe bracket',face-side*.06,yy,z+d*.36,.19,.08,.19);
  }
 }
 for(const s of P.structures){
  const {x,z,w,d,h,baseY,side,mat}=s,r=random(s.id+'/'+s.family+'/'+s.variant),level=Math.max(0,nLOD-s.tier),top=baseY+h;
  // Source-reference architectural motifs. Common primary silhouette geometry is identical at every LOD.
  if(s.family==='observatory'){
   const R=Math.min(w,d)*.43;
   cylinder(s,mat,'observatory stepped foundation',x,baseY+h*.09,z,R*1.10,R*1.14,h*.18,12,true);
   cylinder(s,mat,'observatory ringed tower shaft',x,baseY+h*.43,z,R*.86,R,h*.56,12,true);
   cylinder(s,'stone','upper gallery ring',x,baseY+h*.75,z,R*1.06,R*1.03,h*.085,12,true);
   cylinder(s,'plaster','observatory upper drum',x,baseY+h*.84,z,R*.70,R*.91,h*.10,12,true);
   cylinder(s,'grille','weathered cupola silhouette',x,top-h*.07,z,R*(s.roof%2?.18:.36),R*.72,h*.14,12,true);
   for(let j=0;j<12;j++)if((j+s.variant)%5!==0){const a=j*Math.PI/6;box(s,'stone','broken parapet merlon',x+Math.cos(a)*R*.97,baseY+h*.80,z+Math.sin(a)*R*.97,.25,h*.055,.27,true,0,-a);}
   if(level>0)for(let j=0;j<8;j++){const a=j*Math.PI/4;box(s,'paint','tower slot',x+Math.cos(a)*R*.87,baseY+h*.51,z+Math.sin(a)*R*.87,.07,h*.11,.31,false,0,-a);}
   if(level===2){for(let j=0;j<12;j++){const a=j*Math.PI/6;rod(s,'grille','gallery railing stem',[x+Math.cos(a)*R*.94,baseY+h*.73,z+Math.sin(a)*R*.94],[x+Math.cos(a)*R*.94,baseY+h*.80,z+Math.sin(a)*R*.94],.038);}
    cylinder(s,'stone','mast foot',x,top+h*.025,z,.14,.23,h*.065,8);}
  }else if(s.family==='arcade'){
   box(s,mat,'terraced city lower plinth',x,baseY+h*.16,z,w*.95,h*.32,d*.95,true);
   box(s,mat,'recessed arcade backing',x+side*w*.10,baseY+h*.50,z,w*.70,h*.38,d*.92,true);
   box(s,'stone','arcaded terrace deck',x,baseY+h*.70,z,w*.98,h*.075,d*.99,true);
   box(s,mat,'receding upper city mass',x+side*w*.10,baseY+h*.81,z,w*.65,h*.17,d*.68,true);
   box(s,'stone','broken roof cap',x+side*w*.12,top-h*.035,z+d*.08,w*.58,h*.07,d*.58,true);
   const bays=Math.max(2,Math.floor(d/.95)),face=x-side*w*.46;
   for(let j=0;j<bays;j++){
    const zz=z+(j+.5-bays/2)*d*.84/bays;
    const aw=d*.74/bays,ah=h*.29;for(const sign of [-1,1])box(s,'stone','arcade silhouette pier',face,baseY+h*.33+ah*.32,zz+sign*(aw*.46+.05),.16,ah*.64,.15,true);
    if(level>0)arch(s,zz,baseY+h*.33,face,aw,ah);
   }
   // All LOD retain identical outer plinth/tower/roof masses; arcade faces are detail tier.
   detail(s,r,level);
  }else if(s.family==='pressure'){
   box(s,mat,'industrial pressure works masonry base',x,baseY+h*.21,z,w*.95,h*.42,d*.94,true);
   box(s,'paint','layered industrial shell',x+side*w*.065,baseY+h*.58,z,w*.80,h*.32,d*.86,true);
   box(s,'grille','headworks service platform',x,baseY+h*.75,z,w*.96,h*.055,d*.91,true);
   for(let j=0;j<2+(s.roof%2);j++){const zz=z+(j-.5-(s.roof%2)*.5)*d*.26,hh=h*(.20+.04*j);cylinder(s,'pipe','varied chimney silhouette',x+side*w*.15,baseY+h*.75+hh*.5,zz,w*.09,w*.11,hh,10,true);
    cylinder(s,'grille','chimney lip',x+side*w*.15,baseY+h*.75+hh,zz,w*.106,w*.106,.17,10,true);}
   if(level>0){const face=x-side*w*.44;for(let j=0;j<3;j++){const zz=z+(j-1)*d*.22;rod(s,'pipe','external vertical utility conduit',[face,baseY+h*.18,zz],[face,baseY+h*.70,zz],w*.034,8);}
    rod(s,'pipe','external manifold',[face,baseY+h*.63,z-d*.34],[face,baseY+h*.63,z+d*.34],w*.047,8);detail(s,r,level);}
  }else{
   box(s,mat,'ruined city broad lower terrace',x,baseY+h*.16,z,w*.96,h*.32,d*.94,true);
   box(s,mat,'offset middle terrace',x+side*w*.075,baseY+h*.46,z+d*s.asym*.27,w*.80,h*.28,d*.78,true);
   box(s,'stone','terrace lip',x+side*w*.025,baseY+h*.62,z,w*.86,h*.07,d*.85,true);
   box(s,mat,'asymmetric upper tower',x+side*w*.13,baseY+h*.78,z-d*.11,w*.60,h*.25,d*.60,true);
   box(s,'stone','fractured crown mass',x+side*w*.14,top-h*.045,z+d*.04,w*.48,h*.09,d*.31,true);
   for(let j=0;j<4;j++)if((j+s.variant)%3!==0){const zz=z+(j-1.5)*d*.17;box(s,'stone','irregular fractured parapet',x-side*w*.31,baseY+h*.65,zz,.25,h*.07*(1+j*.12),d*.12,true);}
   detail(s,r,level);
   if(level===2)for(let j=0;j<2;j++){const zz=z+(j-.5)*d*.30;box(s,'grille','salvaged balcony',x-side*w*.43,baseY+h*.48,zz,.41,.13,d*.23);rod(s,'grille','balcony diagonal',[x-side*w*.36,baseY+h*.40,zz],[x-side*w*.57,baseY+h*.48,zz],.044);}
  }
 }
 // An industrial linking gangway on each side joins exterior lower-tier masses only.
 // It does not connect to or obstruct the actual gameplay route.
 for(const sign of [-1,1]){
  const [a,b]=P.structures.filter(s=>s.side===sign&&s.tier===0),ra=Math.min(a.w,a.d),rb=Math.min(b.w,b.d),left=a.z+ra*.22,right=b.z-rb*.22;
  const xLo=Math.max(a.x-ra*.18,b.x-rb*.18),xHi=Math.min(a.x+ra*.18,b.x+rb*.18),yLo=Math.max(a.baseY+a.h*.12,b.baseY+b.h*.12),yHi=Math.min(a.baseY+a.h*.25,b.baseY+b.h*.25);
  const y=(yLo+yHi)/2,x=(xLo+xHi)/2,z=(left+right)/2,len=right-left;
  if(len>1&&xHi-xLo>.18&&yHi-yLo>.22){
   const width=Math.min(.72,xHi-xLo);
   gangways.push({a:a.id,b:b.id,from:[x,y,left],to:[x,y,right],width});
   box(a,'grille','outside connecting gangway',x,y,z,width,.17,len,true);for(const q of [-1,1])box(a,'pipe','outside gangway edge rail',x+q*width*.48,y+.42,z,.06,.08,len,true);
   if(nLOD>0)for(let j=0;j<4;j++){const u=left+(j+.5)*len/4;rod(a,'grille','outside gangway brace',[x-width*.45,y-.10,u],[x+width*.45,y-.60,u],.035);}
  }
 }
 const stats={lod,structures:P.structures.length,parts:parts.length,draws:0,triangles:0,bytes:0,rawBytes:0,dedupEliminated:0};
 // Shared original materials; merge all actual facade geometry by palette key. No new textures/materials.
 for(const [mat,list] of batches){let n=0,m=0;for(const g of list){n+=g.attributes.position.count;m+=g.index?.count||g.attributes.position.count;}
  const p=new Float32Array(n*3),N=new Float32Array(n*3),u=new Float32Array(n*2),ix=new Uint32Array(m);let v=0,j=0;
  for(const g of list){p.set(g.attributes.position.array,v*3);N.set(g.attributes.normal.array,v*3);u.set(g.attributes.uv.array,v*2);if(g.index)for(const i of g.index.array)ix[j++]=v+i;else for(let i=0;i<g.attributes.position.count;i++)ix[j++]=v+i;v+=g.attributes.position.count;g.dispose();}
  const Pbits=new Uint32Array(p.buffer),Nbits=new Uint32Array(N.buffer),Ubits=new Uint32Array(u.buffer),map=new Map(),remap=new Uint32Array(n);let count=0;
  for(let i=0;i<n;i++){const k=[...Pbits.subarray(i*3,i*3+3),...Nbits.subarray(i*3,i*3+3),...Ubits.subarray(i*2,i*2+2)].join(',');let t=deduplicate?map.get(k):undefined;
   if(t===undefined){t=count++;if(deduplicate)map.set(k,t);Pbits.copyWithin(t*3,i*3,i*3+3);Nbits.copyWithin(t*3,i*3,i*3+3);Ubits.copyWithin(t*2,i*2,i*2+2);}remap[i]=t;}
  const I=count<=65535?new Uint16Array(m):new Uint32Array(m);for(let i=0;i<m;i++)I[i]=remap[ix[i]];
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(p.slice(0,count*3),3));geom.setAttribute('normal',new T.BufferAttribute(N.slice(0,count*3),3));geom.setAttribute('uv',new T.BufferAttribute(u.slice(0,count*2),2));geom.setIndex(new T.BufferAttribute(I,1));geom.computeBoundingBox();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,palette.get(mat));mesh.name='district:'+mat;mesh.castShadow=false;mesh.receiveShadow=false;root.add(mesh);owned.push(geom);
  stats.draws++;stats.triangles+=m/3;stats.bytes+=Object.values(geom.attributes).reduce((s,a)=>s+a.array.byteLength,I.byteLength);stats.rawBytes+=p.byteLength+N.byteLength+u.byteLength+ix.byteLength;stats.dedupEliminated+=n-count;
 }
 base.group.add(root);
 // Optional cool fog characteristics, opt-in host district scene only.
 return {root,plan:P,parts,coreParts,gangways,stats,fogHint:{color:P.seam.fogColor,density:P.seam.fogDensity},dispose(){root.removeFromParent();owned.forEach(g=>g.dispose());}};
}
const api={tileProfile,boundary,plan,addDistrict};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.META_DISTRICT_R1=api;
})(globalThis);
