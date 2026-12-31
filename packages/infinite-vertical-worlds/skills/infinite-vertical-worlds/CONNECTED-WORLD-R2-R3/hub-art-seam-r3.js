/* Original connected hub architectural overlay. No source art copied; host injects its authorized material roles. */
(function(g){
'use strict';
function addHubArtWithoutSleeves(T,base,materialFactory,{uvExtent=1.42,lightBudget=2}={}){
 if(T.REVISION!=='160'||!base?.group||base.ports?.length!==6||typeof materialFactory!=='function')throw Error('requires exact Three r160 hub and host material factory');
 if(!Number.isInteger(lightBudget)||lightBudget<1||lightBudget>3)throw Error('bounded light budget must be 1..3');
 const root=new T.Group();root.name='Transit hub R3 — sleeveless vaulted industrial junction';
 const batches=new Map(),owned=[],parts=[],ports=[],lampAnchors=[],roleMats=new Map(),stats={draws:0,triangles:0,geometryBytes:0,parts:0,verticesSaved:0,lights:lightBudget};
 const m=role=>{if(!roleMats.has(role))roleMats.set(role,materialFactory(role,{type:'hub'}));return roleMats.get(role);};
 const floorMat=m('rail').clone();floorMat.polygonOffset=true;floorMat.polygonOffsetFactor=-1;floorMat.polygonOffsetUnits=-1;floorMat.name='Flush old iron floor inlay';roleMats.set('floor',floorMat);
 const claddingMat=m('wall').clone();claddingMat.polygonOffset=true;claddingMat.polygonOffsetFactor=-1;claddingMat.polygonOffsetUnits=-1;claddingMat.name='Flush masonry facing';roleMats.set('clad',claddingMat);
 const trimFace=m('trim').clone();trimFace.polygonOffset=true;trimFace.polygonOffsetFactor=-2;trimFace.polygonOffsetUnits=-2;trimFace.name='Flush aged iron facing';roleMats.set('trimFace',trimFace);
 const lampMat=new T.MeshStandardMaterial({name:'Amber lamp glass',color:0xffd79b,emissive:0xffa34b,emissiveIntensity:2.4,roughness:.38,metalness:0});roleMats.set('lamp',lampMat);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 // deterministic, mild workshop variation; no random flicker or global clock
 const rnd=(a,b)=>{let n=Math.imul(a+17,374761393)^Math.imul(b+101,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295;};
 const box=(w,h,d)=>{const o=new T.BoxGeometry(w,h,d);if(materialFactory.applyBoxUV)materialFactory.applyBoxUV(o,w,h,d);else{const uv=o.attributes.uv,axes=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let j=0;j<4;j++){const k=f*4+j;uv.setXY(k,uv.getX(k)*axes[f][0]/uvExtent,uv.getY(k)*axes[f][1]/uvExtent);}}return o;};
 const shape=(points,depth,bevel=0)=>{const s=new T.Shape();s.moveTo(...points[0]);for(let j=1;j<points.length;j++)s.lineTo(...points[j]);s.closePath();const o=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1});o.translate(0,0,-depth/2+bevel);const u=o.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/uvExtent,u.getY(i)/uvExtent);return o;};
 const cyl=(r,h,n=8)=>{const o=new T.CylinderGeometry(r,r,h,n,1,false),u=o.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2*Math.PI*r/uvExtent,u.getY(i)*h/uvExtent);return o;};
 function frame(port){const outward=port.side==='x'?V(Math.sign(port.x),0,0):V(0,0,Math.sign(port.z));const up=V(0,1,0),right=up.clone().cross(outward);const rot=new T.Matrix4().makeBasis(right,up,outward);rot.setPosition(port.x,0,port.z);return rot;}
 function bake(geo,role,tag,transform,port=-1){geo.applyMatrix4(transform);geo.computeBoundingBox();parts.push({role,tag,port,box:geo.boundingBox.clone()});stats.parts++;
  const material=m(role);if(!batches.has(material))batches.set(material,{material,roles:new Set(),list:[]});const batch=batches.get(material);batch.roles.add(role);batch.list.push(geo);
 }
 const xf=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1));
 const transform=(basis,x,y,z,rx=0,ry=0,rz=0)=>basis.clone().multiply(xf(x,y,z,rx,ry,rz));
 function addBox(role,tag,basis,x,y,z,w,h,d,port=-1){bake(box(w,h,d),role,tag,transform(basis,x,y,z),port);}
 function addCyl(role,tag,basis,x,y,z,r,h,axis,port=-1,n=8){bake(cyl(r,h,n),role,tag,transform(basis,x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0),port);}
 function pipe(basis,points,r,role,tag,port=-1){const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal'),geo=new T.TubeGeometry(curve,Math.max(6,(points.length-1)*4),r,7,false);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*curve.getLength()/uvExtent,uv.getY(i)*2*Math.PI*r/uvExtent);bake(geo,role,tag,basis,port);}
 // Four portal surround families. Exterior sleeve geometry is exclusively supplied by seam R3.
 function portal(port,i){
  const basis=frame(port),type=port.edge.type,style=type==='lift'?'pressure':type==='escalator'?'steel':i%2?'segmental':'round',inner=1.10,spring=2.24,h=style==='segmental'?.50:style==='pressure'?.62:style==='steel'?.74:.94,depth=0;
  ports.push({id:port.edge.id,style,depth,clearWidth:2.2,headroom:2.24,basis:basis.clone()});
  // Outer fitted masonry piers and differing plinths; inner face stays beyond opening.
  for(const side of [-1,1]){
   addBox('wall','portal jamb',basis,side*1.25,1.12,-.085,.30,2.24,.13,i);
   addBox('trimFace','iron pilaster inset',basis,side*1.27,1.14,-.137,.22,2.16,.026,i);
   for(let j=0;j<4;j++)addBox(j===0?'trimFace':'clad','irregular jamb course',basis,side*(1.24+rnd(i,j)*.015),.16+j*.58,-.1375,.20,.15,.025,i);
   for(let j=0;j<5;j++)addCyl('rail','jamb rivet',basis,side*1.27,.30+j*.38,-.137,.034,.026,'z',i,6);

  }
  // Actual closed arch stones with individually varying wedge depths and weathered bevels.
  const N=style==='pressure'?9:style==='steel'?11:13,thick=style==='round'?.29:.23;
  for(let k=0;k<N;k++){const a=k*Math.PI/N+.010,b=(k+1)*Math.PI/N-.010,pts=[];
   for(const theta of [a,(a+b)/2,b])pts.push([inner*Math.cos(theta),spring+h*Math.sin(theta)]);
   for(const theta of [b,(a+b)/2,a])pts.push([(inner+thick)*Math.cos(theta),spring+(h+thick)*Math.sin(theta)]);
   const geo=shape(pts,.23+(.045*rnd(i,k)),.010);
   bake(geo,style==='steel'||style==='pressure'?'gate':'wall','voussoir '+style,transform(basis,0,0,-.175+rnd(i,k+50)*.012),i);
  }
  // Layered front lintel casing only. The seam owns all exterior geometry.
  addBox('trim','front lintel',basis,0,2.76,-.18,2.18,.17,.055,i);
  // Warm glass fixture mounted over each opening, with a local light anchor below it.
  addBox('gate','lamp wall mount',basis,0,3.01,-.19,.52,.22,.16,i);
  addBox('trim','lamp housing cap',basis,0,2.92,-.31,.38,.11,.26,i);
  addBox('lamp','lamp glass',basis,0,2.82,-.31,.25,.12,.18,i);
  for(const u of [-.15,.15])addBox('rail','lamp cage',basis,u,2.82,-.31,.027,.19,.24,i);
  lampAnchors.push(V(0,2.67,-.47).applyMatrix4(basis));
 }
 base.ports.forEach(portal);
 const I=new T.Matrix4();
 // Overhead architecture: deep sectional ceiling panels and ribs. All above capsule.
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){const i=(x+1)*3+z+1;
  addBox('wall','coffer slab',I,x*4,3.64+(rnd(i,5)-.5)*.06,z*4,3.89,.24,3.89);
  addBox('trim','coffer recessed frame X',I,x*4,3.39,z*4-1.74,3.48,.15,.17);
  addBox('trim','coffer recessed frame X',I,x*4,3.39,z*4+1.74,3.48,.15,.17);
  addBox('gate','coffer recessed frame Z',I,x*4-1.74,3.39,z*4,.17,.15,3.48);
  addBox('gate','coffer recessed frame Z',I,x*4+1.74,3.39,z*4,.17,.15,3.48);
 }
 for(const x of [-3.95,0,3.95]){addBox('gate','overhead structural beam',I,x,3.33,0,.23,.38,11.9);addBox('rail','beam lower flange',I,x,3.08,0,.41,.13,11.9);}
 for(const z of [-3.95,0,3.95]){addBox('trim','crossbeam',I,0,3.30,z,11.9,.32,.20);addBox('rail','crossbeam lower flange',I,0,3.09,z,11.9,.11,.36);}
 // Twin crooked perimeter services. Below the ceiling, but above walk height.
 const sides=[{side:'x',x:6,z:0},{side:'x',x:-6,z:0},{side:'z',x:0,z:6},{side:'z',x:0,z:-6}];
 for(let k=0;k<4;k++){
  const p=sides[k],basis=frame(p);
  for(let j=0;j<2;j++){const y=2.60+j*.18;
   const pts=[[-5.6,y,-.28],[-4.1,y+.06,-.32],[-1.9,y+.03,-.32],[.75,y-.025,-.34],[3.45,y+.04,-.29],[5.56,y,-.25]];
   pipe(basis,pts,j?.043:.070,'trim','crooked perimeter pipe');
   for(let u=-5.2;u<5.3;u+=1.48){addCyl('rail','perimeter pipe union',basis,u,y,-.31,j?.064:.091,.08,'x');addBox('gate','perimeter bracket',basis,u,y+.04,-.20,.13,.20,.31);}
  }
  const sidePorts=base.ports.filter(q=>q.side===p.side&&Math.sign(q[q.side])===Math.sign(p[p.side]));
  // Deep material panels occupy only wall regions outside all six clearance envelopes.
  for(let u=-5.64;u<=5.55;u+=.68){
   const world=V(u,0,0).applyMatrix4(basis),distance=Math.min(...sidePorts.map(q=>p.side==='x'?Math.abs(world.z-q.z):Math.abs(world.x-q.x)));
   if(distance<1.46)continue;
   for(let row=0;row<3;row++){
    const w=.57+rnd(k*43+row,Math.round(u*20))*.06,y=.47+row*.72,h=.56+rnd(k+1,row+Math.round(u*20))*.08;
    const points=[[-w/2,-h/2+.015],[w*.46,-h/2],[w/2,h*.42],[w*.43,h/2],[-w*.47,h*.48],[-w/2,h*.35]];
    bake(shape(points,.027,.004),row===0?'trimFace':'clad','irregular wall facing',transform(basis,u,y,-.1365));
    if(rnd(k*11+row,Math.round(u*13))>.42){
     // Jagged tapered fracture path inside panel bounds; flush, not protruding geometry.
     const P=[],UV=[];let x=-w*.29,py=h*.39;
     for(let j=0;j<4;j++){const nx=x+(rnd(k*97+j,Math.round(u*25)+row)-.30)*w*.19,ny=py-h*(.17+.045*rnd(k+j,row+11)),r0=.008*(1-j*.19),r1=.008*(1-(j+1)*.19);
      const v=[[x-r0,py],[x+r0,py],[nx+r1,ny],[nx-r1,ny]];
      for(const z of [0,1,2,0,2,3]){P.push(v[z][0],v[z][1],0);UV.push(v[z][0]/uvExtent,v[z][1]/uvExtent);}x=nx;py=ny;
     }const crack=new T.BufferGeometry();crack.setAttribute('position',new T.Float32BufferAttribute(P,3));crack.setAttribute('uv',new T.Float32BufferAttribute(UV,2));crack.computeVertexNormals();
     bake(crack,'trimFace','tapered face fracture',transform(basis,u,y,-.15));
    }
   }
   addBox('trimFace','wall footing',basis,u,.11,-.14,.62,.19,.02);
  }
 }
 // Flush floor paths: exact y=0; polygon offset removes z-fighting, no raised trip hazard.
 function floorStrip(a,b,w){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)return;
  const geo=new T.PlaneGeometry(w,l);geo.rotateX(-Math.PI/2);geo.rotateY(Math.atan2(dx,dz));const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,0);bake(geo,'floor','flush inlay',xf((a[0]+b[0])/2,0,(a[1]+b[1])/2));}
 for(const p of base.ports){const outward=[p.x,p.z],len=Math.hypot(...outward),v=[outward[0]/len,outward[1]/len];
  floorStrip([v[0]*1.0,v[1]*1.0],[p.x*.97,p.z*.97],.12);}
 for(let k=0;k<12;k++){const a=k*Math.PI/6,b=(k+1)*Math.PI/6;floorStrip([Math.cos(a)*1.02,Math.sin(a)*1.02],[Math.cos(b)*1.02,Math.sin(b)*1.02],.10);}
 // Merge by actual source material identity. Exact indexed attribute tuple dedup, no shape simplification.
 for(const {material,roles,list} of batches.values()){
  const pp=[],nn=[],uu=[],ii=[],seen=new Map();
  for(const geo of list){const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv,pb=new Uint32Array(p.array.buffer),nb=new Uint32Array(n.array.buffer),ub=new Uint32Array(u.array.buffer),remap=new Uint32Array(p.count);
   for(let j=0;j<p.count;j++){const key=[pb[j*3],pb[j*3+1],pb[j*3+2],nb[j*3],nb[j*3+1],nb[j*3+2],ub[j*2],ub[j*2+1]].join(',');let i=seen.get(key);if(i===undefined){i=pp.length/3;seen.set(key,i);pp.push(p.getX(j),p.getY(j),p.getZ(j));nn.push(n.getX(j),n.getY(j),n.getZ(j));uu.push(u.getX(j),u.getY(j));}else stats.verticesSaved++;remap[j]=i;}
   if(geo.index)for(const j of geo.index.array)ii.push(remap[j]);else for(let j=0;j<p.count;j++)ii.push(remap[j]);geo.dispose();
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uu,2));geo.setIndex(pp.length/3<=65535?new T.Uint16BufferAttribute(ii,1):new T.Uint32BufferAttribute(ii,1));geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name='Hub R2 '+[...roles].join('+');mesh.userData.roles=[...roles];mesh.receiveShadow=true;if(roles.has('floor'))mesh.renderOrder=1;root.add(mesh);owned.push(geo);stats.draws++;stats.triangles+=geo.index.count/3;stats.geometryBytes+=geo.index.array.byteLength+Object.values(geo.attributes).reduce((s,a)=>s+a.array.byteLength,0);
 }
 // Local physical light pool: nearest portal lamps emit real direct light with no shadow map cost.
 const lights=Array.from({length:lightBudget},()=>{let l=new T.PointLight(0xffbb76,6.0,5.2,2);l.castShadow=false;root.add(l);return l;});
 function update(state){const x=Number(state?.x)||0,z=Number(state?.z)||0,near=lampAnchors.map((p,i)=>({p,i,d:(p.x-x)**2+(p.z-z)**2})).sort((a,b)=>a.d-b.d||a.i-b.i);
  for(let i=0;i<lights.length;i++){const {p,d}=near[i],l=lights[i];l.position.copy(p);l.intensity=4+4*Math.max(0,1-Math.sqrt(d)/7);}
 }
 base.group.add(root);update({x:0,z:0});
 return{root,parts,ports,lampAnchors,lights,stats,update,dispose(){root.removeFromParent();for(const geo of owned)geo.dispose();floorMat.dispose();claddingMat.dispose();trimFace.dispose();lampMat.dispose();}};
}
// Merge mounted canonical sleeves in the HUB only by material identity. The original local
// source buffers and proper cardinal matrices remain available for exact replay; only
// the merged exact transformed geometry is drawn. Connector endpoints keep same builder.
function batchSleeves(T,hub,seam){
 const group=new T.Group();group.name='Hub shared sleeves (batched)';
 const byMaterial=new Map(),owned=[],stats={draws:0,triangles:0,bytes:0,sourceVertices:0};
 for(const child of seam.children){
  if(child.group.matrixAutoUpdate)throw Error('canonical seam matrix not mounted');const M=child.group.matrix.clone();
  if(!child.group.visible)throw Error('unexpected hidden seam source');
  for(const mesh of child.group.children){const geo=mesh.geometry.clone().applyMatrix4(M),a=byMaterial.get(mesh.material)??{material:mesh.material,p:[],n:[],uv:[],ii:[],role:mesh.userData.role};
   const off=a.p.length/3;a.p.push(...geo.attributes.position.array);a.n.push(...geo.attributes.normal.array);a.uv.push(...geo.attributes.uv.array);for(const n of geo.index.array)a.ii.push(n+off);byMaterial.set(mesh.material,a);stats.sourceVertices+=geo.attributes.position.count;geo.dispose();}
  child.group.visible=false;
 }
 for(const a of byMaterial.values()){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setIndex(a.p.length/3<=65535?new T.Uint16BufferAttribute(a.ii,1):new T.Uint32BufferAttribute(a.ii,1));geo.computeBoundingBox();geo.computeBoundingSphere();const m=new T.Mesh(geo,a.material);m.name='Shared seam hub '+a.role;m.userData.role=a.role;m.receiveShadow=true;group.add(m);owned.push(geo);stats.draws++;stats.triangles+=geo.index.count/3;stats.bytes+=geo.index.array.byteLength+Object.values(geo.attributes).reduce((s,b)=>s+b.array.byteLength,0);}
 hub.group.add(group);
 return{group,stats,dispose(){group.removeFromParent();for(const geo of owned)geo.dispose();for(const child of seam.children)child.group.visible=true;}};
}
function addCombinedHubArt(T,hub,factory,SEAM,opts={}){
 if(!SEAM?.mountHubSleeves)throw Error('exact seam R3 module required');
 let art=null,seams=null,batch=null;
 try{art=addHubArtWithoutSleeves(T,hub,factory,opts);seams=SEAM.mountHubSleeves(T,hub,factory);batch=batchSleeves(T,hub,seams);}
 catch(error){batch?.dispose();seams?.dispose();art?.dispose();throw error;}
 return{art,seams,batch,stats:{draws:art.stats.draws+batch.stats.draws,triangles:art.stats.triangles+batch.stats.triangles,geometryBytes:art.stats.geometryBytes+batch.stats.bytes,hiddenSourceBytes:seams.children.reduce((sum,x)=>sum+x.stats.bytes,0),lights:art.stats.lights},update:s=>art.update(s),dispose(){batch.dispose();seams.dispose();art.dispose();}};
}
const api={addHubArtWithoutSleeves,addCombinedHubArt};if(typeof module!=='undefined')module.exports=api;else g.META_HUB_ART_SEAM_R3=api;
})(typeof globalThis!=='undefined'?globalThis:this);
