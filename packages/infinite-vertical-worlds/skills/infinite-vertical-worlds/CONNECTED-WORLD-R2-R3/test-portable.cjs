/* Portable independent synthetic-material replay. No private project inputs. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const THREE=require(process.env.META_THREE_MODULE||'three');
assert.equal(THREE.REVISION,'160','install three@0.160.0 or point META_THREE_MODULE to its CJS build');
const T=require('../CONNECTED-WORLD-R1/transit.js'),H=require('./hub-art-r2.js'),L=require('./transit-art-r2.js'),C=require('./connector-art-r2.js'),S=require('./transit-seam-r3.js'),R=require('./hub-art-seam-r3.js'),D=require('./district-art-r1.js');
const seed='portable-generic-fixture-v1',texture=new THREE.DataTexture(new Uint8Array([205,205,205,255,145,145,145,255,165,165,165,255,195,195,195,255]),2,2);texture.needsUpdate=true;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
const keys=['stone','plaster','pipe','grille','wood','paint','slab'],palette=new Map(keys.map((k,i)=>[k,new THREE.MeshPhysicalMaterial({name:'fixture:'+k,color:new THREE.Color().setHSL(i/keys.length,.27,.58),map:texture,roughness:.8,metalness:i%3*.1})]));
function material(k){const m=palette.get(k);assert(m,'unknown fixture material '+k);return m;}
function applyBoxUV(g,w,h,d){const uv=g.attributes.uv,faces=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let j=0;j<4;j++){const i=f*4+j;uv.setXY(i,uv.getX(i)*faces[f][0]/1.42,uv.getY(i)*faces[f][1]/1.42);}return g;}
function factory(k,e={}){return material(({deck:e.type==='stairs'?'wood':'slab',wall:'stone',rail:'grille',trim:'pipe',gate:'paint'})[k]);}
factory.applyBoxUV=applyBoxUV;
const mats={factory,material,applyBoxUV},V=(...a)=>new THREE.Vector3(...a),ray=new THREE.Raycaster();
const stats={geometryTriangles:0,finiteMeshes:0,routeStates:0,supportRays:0,directedRoutes:0,seamBuffers:0,hubReturns:0,artParts:0,districtNearTriangles:0,districtFarTriangles:0,districtReturns:0,cacheEvictions:0};
function assertGeo(root){root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;assert(p&&p.array.every(Number.isFinite));if(g.attributes.normal)assert(g.attributes.normal.array.every(Number.isFinite));if(g.attributes.uv)assert(g.attributes.uv.array.every(Number.isFinite));stats.finiteMeshes++;
 const ix=g.index?.array;const n=ix?.length||p.count;for(let j=0;j<n;j+=3){const a=V().fromBufferAttribute(p,ix?ix[j]:j),b=V().fromBufferAttribute(p,ix?ix[j+1]:j+1),c=V().fromBufferAttribute(p,ix?ix[j+2]:j+2);assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-15,'degenerate art triangle');stats.geometryTriangles++;}});}
function bytes(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}
function expanded(root){let h=crypto.createHash('sha256');root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,ix=g.index?.array||Array.from({length:g.attributes.position.count},(_,i)=>i);for(const i of ix)for(const k of ['position','normal','uv']){const a=g.attributes[k];if(a)h.update(new Uint8Array(a.array.buffer,a.array.byteOffset+i*a.itemSize*a.array.BYTES_PER_ELEMENT,a.itemSize*a.array.BYTES_PER_ELEMENT));}});return h.digest('hex');}
function sameSleeve(a,b){assert.equal(a.group.children.length,b.group.children.length);for(let i=0;i<a.group.children.length;i++){const x=a.group.children[i],y=b.group.children[i];assert.strictEqual(x.material,y.material);for(const name of ['position','normal','uv']){assert(bytes(x.geometry.attributes[name].array).equals(bytes(y.geometry.attributes[name].array)));stats.seamBuffers++;}assert(bytes(x.geometry.index.array).equals(bytes(y.geometry.index.array)));stats.seamBuffers++;}}
function sampleSupport(base,seams,s,e){base.update(s);base.group.updateMatrixWorld(true);const meshes=base.boxes.filter(b=>b.role==='deck'&&b.mesh.visible).map(b=>b.mesh);for(const a of seams.children)meshes.push(a.group.children.find(o=>o.userData.role==='deck'));ray.set(V(s.x,e.rise+5,Math.max(1e-6,Math.min(e.length-1e-6,s.z))),V(0,-1,0));const hit=ray.intersectObjects(meshes,false);assert(hit.length&&Math.min(...hit.map(x=>Math.abs(x.point.y-s.y)))<.001,'route support lost');stats.supportRays++;}
const fixtures=new Map();for(let n=-25;n<26&&fixtures.size<30;n++)for(const e of T.neighbors(T.tile(n,-n-2,n*3),seed))fixtures.set(e.type+':'+e.width,e);assert.equal(fixtures.size,30);
for(const e of fixtures.values()){
 const base=T.createMeshes(THREE,e,factory),old=base.boxes.map(b=>[b.mesh.geometry,b.mesh.material,b.mesh.visible]),seams=S.mountConnectorSleeves(THREE,T,e,base,factory);
 for(const from of [e.a,e.b]){
  const hub=T.createHub(THREE,from,factory,seed),hs=S.mountHubSleeves(THREE,hub,factory),a=hs.children.find(x=>x.p.edge.id===e.id),b=seams.children.find(x=>T.equal(x.from,from));sameSleeve(a,b);
  const p=hub.ports.find(x=>x.edge.id===e.id),basis=S.basisHub(THREE,p),start=V(.23,0,-.4).applyMatrix4(basis),N=V(0,0,1).transformDirection(basis),hc=T.createHubController(from,{seed,start:[start.x,start.z]});
  let k=0;while(!hc.state.exit&&k++<60)hc.tick(N.x,N.z);assert.equal(hc.state.exit?.edge.id,e.id);const view={yaw:Math.atan2(N.x,N.z)+.37,pitch:-.24},pose=S.hubToConnectorPose(THREE,T,p,from,hc.state,view),sign=T.equal(from,e.a)?1:-1,c=S.createController(T,e,{from,pose});c.tick({forward:-sign});assert(c.state.exit&&T.equal(c.state.exit,from));
  const ret=S.connectorToHubPose(THREE,T,p,from,c.state,pose);assert(Math.hypot(ret.x-hc.state.x,ret.z-hc.state.z)<1e-10);assert(Math.hypot(Math.sin(ret.yaw)-Math.sin(view.yaw),Math.cos(ret.yaw)-Math.cos(view.yaw))<1e-10);assert.equal(ret.pitch,view.pitch);stats.hubReturns++;
  hs.dispose();hub.dispose();
  const ctrl=S.createController(T,e,{from}),raw=T.createController(e,{from});let boarded=false,iter=0;
  while(!ctrl.state.exit&&iter++<5000){const s=ctrl.state,input={forward:sign,lateral:0};if(e.type==='lift'){if(!s.boarded&&!boarded)input.call=sign===1?0:1;if(s.boarded)boarded=true;if(boarded){input.call=sign===1?1:0;if(s.boarded&&Math.abs(s.platformY-(sign===1?e.rise:0))>1e-7)input.forward=0;}}
   ctrl.tick(input);raw.tick(input);assert.deepEqual(ctrl.state,raw.state);stats.routeStates++;if(iter%13===0||ctrl.state.exit)sampleSupport(base,seams,ctrl.state,e);}
  assert(ctrl.state.exit&&T.equal(ctrl.state.exit,sign===1?e.b:e.a));stats.directedRoutes++;
 }
 seams.dispose();for(let i=0;i<old.length;i++){assert.strictEqual(base.boxes[i].mesh.geometry,old[i][0]);assert.strictEqual(base.boxes[i].mesh.material,old[i][1]);if(!base.boxes[i].dynamic)assert.equal(base.boxes[i].mesh.visible,old[i][2]);}
 if(['vault','gallery','bridge'].includes(e.type)){const a=C.addConnectorArt(THREE,e,base,{materials:mats,addLights:false});assertGeo(a.root);assert(a.stats.draws<=8&&a.stats.triangles<40000);for(const p of a.parts){const b=p.box,h=e.width/2-.28;assert(b.min.z>=e.landing-1e-7&&b.max.z<=e.length-e.landing+1e-7);assert(!(b.min.x<h&&b.max.x>-h&&b.min.y<2.07&&b.max.y>0));}stats.artParts+=a.parts.length;a.dispose();}
 if(e.type==='lift'){const a=L.addLiftArt(THREE,e,base,{boxUV:applyBoxUV});assertGeo(a.root);assert(a.stats.draws<=12);for(let i=0;i<=10;i++){a.update({platformY:e.rise*i/10});assert(a.ropes.instanceMatrix.array.every(Number.isFinite));}a.dispose();}
 base.dispose();
}
const cache=new T.BoundedCache(27,()=>stats.cacheEvictions++);for(let i=0;i<60;i++){const t=T.tile(BigInt(i)*9007199254740993n,-BigInt(i),BigInt(i));cache.update(t,k=>({k:T.key(k)}),seed);assert(cache.map.size<=27);}
const resident=cache.map.size;cache.clear();assert.equal(cache.map.size,0);assert(stats.cacheEvictions>=resident);
const signatures=new Set(),signed=[T.tile(2,-3,4),T.tile(-7,9,-11),T.tile(9007199254740995n,-9007199254740997n,6n),T.tile(-9007199254740999n,8n,13n)];
for(const t of signed){
 const h=T.createHub(THREE,t,factory,seed),a=H.addHubArt(THREE,h,factory,{lightBudget:2});assertGeo(a.root);a.update({x:0,z:0});assert.equal(a.lights.length,2);a.dispose();
 const combined=R.addCombinedHubArt(THREE,h,factory,S,{lightBudget:2});assert(combined.stats.draws<=18&&combined.stats.lights===2);assertGeo(combined.art.root);assertGeo(combined.batch.group);combined.update({x:0,z:0});combined.dispose();h.dispose();
 for(const axis of ['x','y','z'])for(const sign of [-1,1]){const e=T.edge(t,axis,sign,seed),rev=T.edge(T.offset(t,axis,sign),axis,-sign,seed);assert.equal(e.id,rev.id);assert.deepEqual(D.boundary(t,axis,sign,seed),D.boundary(T.offset(t,axis,sign),axis,-sign,seed));if(!['gallery','bridge'].includes(e.type)||signatures.has(e.id))continue;signatures.add(e.id);
  const b=T.createMeshes(THREE,e,factory),near=D.addDistrict(THREE,e,b,{materials:mats}),farBase=T.createMeshes(THREE,e,factory),far=D.addDistrict(THREE,e,farBase,{materials:mats,lod:'far'}),revBase=T.createMeshes(THREE,rev,factory),back=D.addDistrict(THREE,rev,revBase,{materials:mats});
  assert.deepEqual(near.plan,far.plan);assert.deepEqual(near.coreParts,far.coreParts);assert.equal(expanded(near.root),expanded(back.root));assert(near.stats.triangles>far.stats.triangles&&near.stats.draws<=7);
  for(const p of near.parts){const q=p.box;assert(Math.max(q.min.x-e.width/2,-q.max.x-e.width/2)>=2.5-1e-6);assert(q.min.z>=e.landing-1e-6&&q.max.z<=e.length-e.landing+1e-6);}
  for(const o of near.root.children)assert.strictEqual(o.material,material(o.name.split(':')[1]));assertGeo(near.root);stats.districtNearTriangles+=near.stats.triangles;stats.districtFarTriangles+=far.stats.triangles;stats.districtReturns++;
  near.dispose();far.dispose();back.dispose();b.dispose();farBase.dispose();revBase.dispose();
 }}
assert(stats.districtReturns>=6);assert(stats.districtFarTriangles<stats.districtNearTriangles);for(const m of palette.values())m.dispose();texture.dispose();
const receipt={threeRevision:THREE.REVISION,fixture:'synthetic 2x2 texture; no private material/runtime or reference assets',fixtureTypes:fixtures.size,signedFixtureTiles:signed.length,...stats,cacheLimit:27,scope:'portable CPU synthetic replay only; native/browser, private source art parity, physical device FPS, whole-world acceptance not proven'};
if(process.argv.includes('--write-receipt'))fs.writeFileSync(path.join(__dirname,'portable-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
