// Hybrid Foliage v08-fixed donor: these are the two EXACT folded triangles, before transforms.
export const HYBRID_LEAF=Object.freeze([0,0,0,-.65,.35,.08,0,1,0,0,0,0,0,1,0,.65,.35,-.08]);
export const FOLIAGE_PROVENANCE=Object.freeze({hybrid:'9d541928f189d9e1494b91d4a6240dd49759b1480f19f4fb397b36a20afd176e',fall:'e8c31af075d8f09b4c06e873f77ce48ff60b5814312e0631d56d1af5359c6a99'});
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const pickNumber=(x,d)=>Number.isFinite(x)?x:d;
const PALETTE=[0xecc750,0xf18b36,0xb95240,0x784538];
const WIND=[.8,.6], SCRIPT_VERSION='conseq-hybrid-08-01';
function random(seed){let z=seed>>>0;return()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}}
function stableSeed(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function foliageVitality(v={}){
 const dry=clamp(pickNumber(v.dry,0)),canopy=clamp(pickNumber(v.canopy,1));
 return {dry,canopy,stage:v.stage??(canopy<=.001?'bare':dry>.65?'dry':dry>.24?'thirsty':'lush')}
}
// New trees can use their actual crown lobes or the procedural donor profiles. Profiles are
// the scale relationships of the donor's three tree families, in local tree-height units.
export function donorTreeClusters(profile='birch',height=1,seed=82){
 const r=random(seed),h=Math.max(.2,pickNumber(height,1));
 const at=(x,y,z,rx,ry,rz,color,weight)=>({position:[x*h,y*h,z*h],scale:[rx*h,ry*h,rz*h],color,weight});
 if(profile==='pine')return Array.from({length:8},(_,j)=>{const rr=((2.7*(1-j/8)+.2)/13);return at(0,.24+.09*j,0,rr,(.48+rr*13*.18)/13,rr,0x437742,1)});
 if(profile==='oak')return Array.from({length:5},(_,j)=>{const a=j*2.4;return at(Math.cos(a)*.19,.78+r()*.11,Math.sin(a)*.19,.21,.177,.21,0x628c37,1)});
 return [at(0,.77,0,.145,.25,.14,0x719b43,680),...Array.from({length:3},(_,j)=>at((r()-.5)*.20,.45+j*.10,(r()-.5)*.17,.065,.11,.065,0x819d47,120))];
}
// Caller supplies the existing scene/world/RAF. The system creates no context, new animation
// loop, new lights, textures, external assets, terrain, camera or game-state writes.
export function createHybridFoliage(T,{world,surface,fallLimit=64,litterLimit=56}={}){
 if(!world||typeof surface!=='function')throw new TypeError('A world root and radial surface(normal) are required');
 fallLimit=clamp(Math.round(fallLimit),8,112);litterLimit=clamp(Math.round(litterLimit),0,128);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(HYBRID_LEAF,3));geometry.computeVertexNormals();
 const palettes=PALETTE.map(x=>new T.Color(x)),clock={value:0},wind={value:new T.Vector2(...WIND)},windPower={value:1};
 const forest=new Map(),flights=[],litter=[];
 const fallenMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91,metalness:0});
 const fallMesh=new T.InstancedMesh(geometry,fallenMaterial,fallLimit+litterLimit);
 fallMesh.name='HybridFoliage:detached';fallMesh.count=0;fallMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);fallMesh.receiveShadow=true;fallMesh.frustumCulled=false;fallMesh.visible=false;world.add(fallMesh);
 const matrix=new T.Matrix4(),quaternion=new T.Quaternion(),vector=new T.Vector3(),scale=new T.Vector3(),colour=new T.Color();
 const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1),right=new T.Vector3(1,0,0),view=new T.Vector3(),origin=new T.Vector3(),scratch=new T.Vector3(),dq=new T.Quaternion(),euler=new T.Euler();
 const full=new T.Quaternion(),baseQ=new T.Quaternion();let poolChanged=false,drawn=0,windSettings=[...WIND],ended=false;
 const colorMix=(base,seed,dry,out)=>{const j=Math.min(3,Math.floor(seed*4));return out.copy(base).lerp(palettes[j],ease((dry-(.12+seed*.33))/.58))};
 const declareVarying='attribute float aHybridHue; varying vec2 vHybridLeaf; varying float vHybridHue; uniform float uHybridTime,uHybridWindStrength; uniform vec2 uHybridWind;';
 function prepare(material,uniform,depth=false){
  material.customProgramCacheKey=()=>SCRIPT_VERSION+(depth?'d':'c');
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uHybridTime:clock,uHybridWind:wind,uHybridWindStrength:windPower,uHybridDry:uniform});
   palettes.forEach((p,i)=>{s.uniforms['uHybridAutumn'+i]={value:p}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+declareVarying).replace('#include <begin_vertex>',`#include <begin_vertex>
      vHybridLeaf=position.xy;
      vHybridHue=aHybridHue;
      vec3 hf=instanceMatrix[3].xyz*14.0;
      float phase=dot(hf.xz,uHybridWind);
      float w=uHybridWindStrength*(sin(uHybridTime*1.7+phase*.23)+.35*sin(uHybridTime*3.4+phase*.7));
      transformed.x+=transformed.y*w*.23;
      transformed.z+=transformed.y*sin(uHybridTime*2.0+hf.x)*.22*uHybridWindStrength;
   `);
   if(!depth)s.fragmentShader=s.fragmentShader
    .replace('#include <common>',`#include <common>
     varying vec2 vHybridLeaf; varying float vHybridHue; uniform float uHybridDry;
     uniform vec3 uHybridAutumn0,uHybridAutumn1,uHybridAutumn2,uHybridAutumn3;
    `)
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec3 autumn=vHybridHue<.25?uHybridAutumn0:vHybridHue<.5?uHybridAutumn1:vHybridHue<.75?uHybridAutumn2:uHybridAutumn3;
     diffuseColor.rgb=mix(diffuseColor.rgb,autumn,smoothstep(.12+vHybridHue*.33,.70+vHybridHue*.33,uHybridDry));
     diffuseColor.rgb*=.83+.22*vHybridLeaf.y+.13*(1.-abs(vHybridLeaf.x));
     if(abs(vHybridLeaf.x)<.045)diffuseColor.rgb*=1.12;
    `);
  };
  return material;
 }
 function adaptedClusters(crown){
  return crown.children.filter(m=>m.isMesh&&m.visible&&m.material?.color).map(node=>({node,position:node.position.toArray(),scale:node.scale.toArray(),color:node.material.color,weight:1}));
 }
 function register(id,{root,crown,clusters=null,seed=null,density=648,leafSize=.205,profile='birch',height=1,hideSource=true,initial}={}){
  if(ended||typeof id!=='string'||!id||forest.has(id))throw new Error('Tree foliage requires a fresh, stable id');
  if(!root||!crown)throw new Error('Place the caller-owned trunk/crown before registering foliage');
  const unique=seed??stableSeed(id),r=random(unique);
  const raw=adaptedClusters(crown),existing=Array.isArray(clusters)?clusters:raw.length?raw:donorTreeClusters(profile,height,unique),length=existing.length;
  if(!length)throw new Error('Foliage crown has no lobes');
  density=clamp(Math.round(pickNumber(density,648)),24,1080);
  const array=[],draft=new T.Color(),total=existing.reduce((sum,g)=>sum+Math.max(.01,g.weight??1),0);
  // Keep the donor's jittered ellipsoid axis projection and colour arithmetic with the approved
  // original lobe colours. Use a separate LCG so original waters/stars never consume new draws.
  let received=0;
  existing.forEach((g,index)=>{
   const [x,y,z]=g.position,[rx,ry,rz]=g.scale;const base=g.color?.isColor?g.color:new T.Color(g.color??0x6b9940);
   const n=index===length-1?density-received:Math.floor(density*Math.max(.01,g.weight??1)/total);received+=n;
   for(let j=0;j<n;j++){
    const u=r()*2-1,a=r()*6.283,b=Math.sqrt(1-u*u),jitter=.87+r()*.22;
    const p=new T.Vector3(x+rx*b*Math.cos(a)*jitter,y+ry*u*jitter,z+rz*b*Math.sin(a)*jitter);
    const l=(.13+r()*.23)*leafSize,v=.85+.2*(u+1)/2;
    draft.copy(base);draft.setRGB(draft.r*(.65+r()*.48)*v,draft.g*(.65+r()*.48)*v,draft.b*(.65+r()*.48)*v);
    const long=l*(.9+r()*.7),yaw=r()*6.28,pitch=.55+(r()-.5)*1.44,roll=(r()-.5)*.71;
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
    array.push({p,q,l,long,hue:r(),rank:r(),color:draft.clone()});
   }
  });
  array.sort((a,b)=>a.rank-b.rank);const geo=geometry.clone();
  geo.setAttribute('aHybridHue',new T.InstancedBufferAttribute(new Float32Array(array.map(x=>x.hue)),1));
  const dry={value:0},material=prepare(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.88,metalness:0}),dry);
  const depth=prepare(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),dry,true);
  const mesh=new T.InstancedMesh(geo,material,array.length);mesh.name='HybridFoliage:'+id;mesh.receiveShadow=true;mesh.castShadow=true;mesh.customDepthMaterial=depth;
  array.forEach((o,i)=>{
   mesh.setMatrixAt(i,matrix.compose(o.p,o.q,scale.set(o.l,o.long,o.l)));
   mesh.setColorAt(i,o.color);
  });mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=Math.max(.05,leafSize*.12);
  // Hide, do not edit, the existing V1.9 solids being replaced. Branches and trunk never enter this list.
  const originals=hideSource?raw.map(g=>g.node):[];for(const node of originals)node.visible=false;
  crown.add(mesh);
  const tree={id,root,crown,array,mesh,depth,uniform:dry,live:array.length,lod:1,stage:'lush',target:null,transition:null,originals,
   detachTotal:0,settledTotal:0,skipBudget:0,dropClock:0,dry:0,canopy:1};
  forest.set(id,tree);setVitality(id,initial??{},{seconds:0});return tree.mesh;
 }
 function toLocal(obj,point,out){
  out.copy(point);obj.localToWorld(out);world.worldToLocal(out);return out;
 }
 function scatterVectors(n){
  const u=new T.Vector3().crossVectors(up,n);if(u.lengthSq()<.036)u.crossVectors(right,n);u.normalize();
  const v=new T.Vector3().crossVectors(n,u).normalize();return [u,v];
 }
 function appendFalling(tree,leaf){
  // Every sampled falling leaf starts at the matrix of a leaf actually detached from the crown.
  const p=toLocal(tree.crown,leaf.p,new T.Vector3()),n=p.clone().normalize(),r=p.length();
  const [east,north]=scatterVectors(n);tree.crown.getWorldQuaternion(full);world.getWorldQuaternion(baseQ).invert();
  const start=baseQ.multiply(full).multiply(leaf.q).clone(),seed=leaf.hue;
  const d=1.02+.77*seed,base=colorMix(leaf.color,seed,Math.max(.31,tree.dry),new T.Color());
  flights.push({id:tree.id,p,n,r,east,north,start,base,leaf,seed,elapsed:0,dur:d});
  tree.detachTotal++;poolChanged=true;
 }
 function putLitter(tree,entry,point,n){
  if(litterLimit===0)return;
  if(litter.length>=litterLimit)litter.shift();
  const q=new T.Quaternion().setFromUnitVectors(forward,n).multiply(new T.Quaternion().setFromAxisAngle(forward,entry.seed*6.283));
  litter.push({id:tree.id,p:point.clone(),q,base:entry.base,leaf:entry.leaf,seed:entry.seed});tree.settledTotal++;poolChanged=true;
 }
 function seedLitter(tree){
  if(litterLimit===0)return;
  const laid=tree.array.length-tree.live,n=Math.min(22,Math.floor(laid*.078));const a=tree.root.position.clone().normalize(),[east,north]=scatterVectors(a);
  for(let i=0;i<n;i++){
   const o=tree.array[tree.array.length-1-i],f=o.hue*6.283;vector.copy(a).addScaledVector(east,Math.cos(f)*(.045+.11*o.rank)).addScaledVector(north,Math.sin(f)*(.045+.11*o.rank)).normalize();
   scratch.copy(vector).multiplyScalar(surface(vector)+.016);putLitter(tree,{base:colorMix(o.color,o.hue,tree.dry,new T.Color()),leaf:o,seed:o.hue},scratch,vector);
  }
 }
 function setVitality(id,input,{seconds=0,from=null}={}){
  const tree=forest.get(id);if(!tree)throw new Error('Unknown tree: '+id);
  const v=foliageVitality(input),live=Math.round(v.canopy*tree.array.length);
  if(seconds>0&&tree.target&&tree.target.dry===v.dry&&tree.target.canopy===v.canopy&&!from)return false;
  const prior=from?foliageVitality(from):null;
  if(prior){tree.live=Math.round(prior.canopy*tree.array.length);tree.dry=prior.dry;tree.uniform.value=prior.dry;}
  tree.target=v;tree.stage=v.stage;
  if(!seconds){
   tree.dry=v.dry;tree.live=live;tree.uniform.value=v.dry;tree.transition=null;
   for(let i=litter.length-1;i>=0;i--)if(litter[i].id===id)litter.splice(i,1);seedLitter(tree);poolChanged=true;
  }else{
   tree.transition={t:0,seconds:clamp(seconds,.45,14),fromDry:tree.dry,fromLive:tree.live,toDry:v.dry,toLive:live};
   tree.dropClock=0;tree.skipBudget=0;
  }
  tree.canopy=tree.live/tree.array.length;return true;
 }
 function drawPool(dt){
  if(!flights.length&&!poolChanged)return;
  let n=0;
  for(let i=0;i<flights.length;){
   const d=flights[i],unit=clamp((d.elapsed+=dt)/d.dur),s=d.seed;
   // MOTION.leafFall=15 adapted from exact donor: linear fall (planet radial coordinates),
   // windward drift, sin(life*12+s*5) flutter, roll with 10 radians per descent. No fract/reset.
   const side=(Math.sin(unit*12+s*5)-Math.sin(s*5))*.037;
   vector.copy(d.n).addScaledVector(d.east,unit*(.032+.081*windSettings[0])*windPower.value)
    .addScaledVector(d.north,unit*(.026+.078*windSettings[1])*windPower.value+side).normalize();
   const ground=surface(vector)+.017;
   scratch.copy(vector).multiplyScalar(Math.max(ground,d.r+(ground-d.r)*unit));
   if(unit>=1){
    const tree=forest.get(d.id);if(tree)putLitter(tree,d,scratch,vector);flights.splice(i,1);continue;
   }
   const f=Math.min(1,unit*5.5);
   quaternion.copy(d.start).multiply(dq.setFromEuler(euler.set((.9+.3*Math.sin(unit*12+s*5))*f,.27*unit,unit*10.0)));
   fallMesh.setMatrixAt(n,matrix.compose(scratch,quaternion,scale.set(d.leaf.l,d.leaf.long,d.leaf.l)));
   fallMesh.setColorAt(n++,d.base);i++;
  }
  for(const d of litter){
   fallMesh.setMatrixAt(n,matrix.compose(d.p,d.q,scale.set(d.leaf.l*.95,d.leaf.long*.91,d.leaf.l*.95)));fallMesh.setColorAt(n++,d.base);
  }
  if(n){
   fallMesh.instanceMatrix.needsUpdate=true;fallMesh.instanceColor.needsUpdate=true;
  }
  fallMesh.count=n;fallMesh.visible=n>0;drawn=n;poolChanged=false;
 }
 function frame(dt,t,camera=null){
  if(ended)return;dt=clamp(pickNumber(dt,0),0,.05);clock.value=pickNumber(t,clock.value+dt);
  if(camera)camera.getWorldPosition(view);
  for(const tree of forest.values()){
   if(camera){
    tree.root.getWorldPosition(origin);const distance=view.distanceTo(origin);
    const old=tree.lod;
    tree.lod=old===1?(distance>24?.52:1):old>.4?(distance<21?1:distance>44?.25:.52):(distance<40?.52:.25);
    tree.mesh.castShadow=distance<30;
   }
   if(tree.transition){
    const e=tree.transition,p=clamp((e.t+=dt)/e.seconds);
    tree.dry=e.fromDry+(e.toDry-e.fromDry)*ease(p/.74);tree.uniform.value=tree.dry;
    // Colour leads detachment during drought. Growth does not suck dead leaves back into the branches.
    const loss=e.toLive<e.fromLive,fade=loss?ease((p-.25)/.72):ease((p-.13)/.84);
    const previous=tree.live,desired=Math.round(e.fromLive+(e.toLive-e.fromLive)*fade);
    if(desired<previous&&tree.lod>=.5){
     const cap=Math.min(3,fallLimit-flights.length);const step=Math.max(1,Math.ceil(tree.array.length/fallLimit*.85));
     for(let i=previous-1,emitted=0;i>=desired&&emitted<cap;i--){
      if((tree.skipBudget++%step)!==0)continue;appendFalling(tree,tree.array[i]);emitted++;
     }
    }
    tree.live=desired;tree.canopy=desired/tree.array.length;
    if(!loss&&p>.34&&p<1&&litter.length&&Math.floor(e.t*14)!==tree.dropClock){
     tree.dropClock=Math.floor(e.t*14);const i=litter.findIndex(v=>v.id===tree.id);if(i>=0){litter.splice(i,1);poolChanged=true}
    }
    if(p>=1){
     tree.transition=null;tree.dry=e.toDry;tree.uniform.value=e.toDry;tree.live=e.toLive;tree.canopy=tree.live/tree.array.length;
     if(!loss&&tree.canopy>=.995){for(let i=litter.length-1;i>=0;i--)if(litter[i].id===tree.id){litter.splice(i,1);poolChanged=true}}
    }
   }
   tree.mesh.count=Math.ceil(tree.live*tree.lod);tree.mesh.visible=tree.mesh.count>0;
  }
  drawPool(dt);
 }
 function stats(id){const t=forest.get(id);if(!t)return null;
  return {id,canopy:t.canopy,dry:t.dry,stage:t.stage,live:t.live,drawn:t.mesh.count,total:t.array.length,detached:t.detachTotal,settled:t.settledTotal,active:flights.filter(d=>d.id===id).length,litter:litter.filter(d=>d.id===id).length,palette:PALETTE.slice(),maxFlight:fallLimit,renderedFallInstances:drawn,
   sample:flights.filter(d=>d.id===id).slice(0,2).map(d=>({age:d.elapsed,life:d.elapsed/d.dur,seed:d.seed,origin:d.p.toArray()}))};
 }
 function setWind(dir,strength=1){
  if(!Array.isArray(dir)||!dir.every(Number.isFinite)||dir.length!==2)return;
  const n=Math.hypot(...dir)||1;windSettings=dir.map(v=>v/n);wind.value.set(...windSettings);windPower.value=clamp(pickNumber(strength,1),0,3);
 }
 function remove(id){
  const t=forest.get(id);if(!t)return false;t.crown.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose();t.depth.dispose();
  for(const m of t.originals)m.visible=true;
  for(const a of [flights,litter])for(let i=a.length-1;i>=0;i--)if(a[i].id===id)a.splice(i,1);
  forest.delete(id);poolChanged=true;return true;
 }
 function dispose(){if(ended)return;for(const id of forest.keys())remove(id);world.remove(fallMesh);fallenMaterial.dispose();geometry.dispose();ended=true}
 return {register,setVitality,setWind,frame,stats,remove,dispose};
}
