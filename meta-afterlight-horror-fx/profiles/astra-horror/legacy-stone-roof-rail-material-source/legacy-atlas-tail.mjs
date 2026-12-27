const qs=new URLSearchParams(location.search),seed=Number(qs.get('seed')||51081),size=Number(qs.get('size')||512),V=(...q)=>new T.Vector3(...q);
const art=METAWorldKit.library(),materials={};
for(let [key,role,s]of [['stone','masonry-face',997],['slab','pavement',341],['plaster','flaking-plaster',472],['back','mortar',278],['deep','deep-plaster',183],['pipe','rust-pipe',726],['grille','aged-grille',811],['barkwood','barkwood-detail',841]])materials[key]=bakeDetail(T,role,s,size).material;
for(let k of ['pipe','barkwood'])materials[k].vertexColors=false;
for(let [k,from]of Object.entries({stone:'stone',metal:'grille',plaster:'deep'})){let dst=art[k],src=materials[from];for(let a of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[a]=src[a];dst.bumpMap=null;dst.bumpScale=0;dst.needsUpdate=true;}
const {root,scene,architecture,surf}=buildLegacyFixture(T,art,materials),targets=legacyTargetGroups(root);
scene.background=new T.Color(0x27313a);scene.fog=null;for(let o of scene.children)if(o!==root)o.visible=false;
const original=new Map(),updated=new Map();for(let owner of targets)owner.traverse(o=>{if(o.isMesh)original.set(o,{geometry:o.geometry,material:o.material})});
const receipt=applyLegacyMaterialSource(T,root,{seed,size,wet:true});for(let [o,v]of original)updated.set(o,{geometry:o.geometry,material:o.material});
root.updateMatrixWorld(true);
const hemi=new T.HemisphereLight(0xdbe5f1,0x56534b,1.05),key=new T.DirectionalLight(0xf4e7d8,2.45),fill=new T.DirectionalLight(0xa7c6e4,.55);key.position.set(4,7,6);fill.position.set(-4,3,-5);scene.add(hemi,key,fill);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.035;renderer.shadowMap.enabled=false;document.body.appendChild(renderer.domElement);
const cam=new T.PerspectiveCamera(42,innerWidth/innerHeight,.015,160);const names={stone:root.children.filter(o=>/^arcade pier [12]|^open stone arcade bay 1/.test(o.name)),roof:root.children.filter(o=>/^riveted steel roof truss [12]|^cast iron canopy column [01]/.test(o.name)),rail:root.children.filter(o=>/^curved embedded twin tram rails|^Broken flooded paving sector|^solid foundation/.test(o.name))};
function pickMesh(ownerTest,meshTest,score){let items=[];for(let q of targets)if(ownerTest(q.name))q.traverse(o=>{if(o.isMesh&&meshTest(o)){let b=new T.Box3().setFromObject(o),c=b.getCenter(V(0,0,0));items.push({o,c,score:score(c,o)})}});items.sort((a,b)=>a.score-b.score);if(!items.length)throw Error('missing fixture');return items[0];}
const stoneShell=pickMesh(n=>n==='arcade pier 1',o=>/lime plaster shell/.test(o.name),(c)=>Math.abs(c.y-2.9)+Math.max(0,-4.1-c.x)*10);
const archTarget=pickMesh(n=>n==='open stone arcade bay 1',o=>/structural voussoir/.test(o.name),c=>Math.abs(c.y-7.1)+Math.abs(c.z-.65)*.3);
const roofTarget=pickMesh(n=>n==='riveted steel roof truss 1',o=>/gusset plate/.test(o.name),c=>Math.abs(c.x-1.0)+Math.abs(c.y-9.5)*.15);
const glassTarget=pickMesh(n=>/^riveted steel roof truss/.test(n),o=>o.material?.userData?.std08?.role==='roof-glass',c=>Math.abs(c.x-4)+Math.abs(c.z-2)*.15);
const railMesh=pickMesh(n=>n==='curved embedded twin tram rails',o=>/I-section/.test(o.name),c=>-c.x).o;
const railA=railMesh.geometry.attributes.position;let railPoint=null,dist=Infinity;for(let i=0;i<railA.count;i++){let p=V(0,0,0).fromBufferAttribute(railA,i).applyMatrix4(railMesh.matrixWorld),d=Math.abs(p.z-5.9)+Math.abs(p.y-.19)*.24;if(d<dist){dist=d;railPoint=p}}
const sleeper=pickMesh(n=>n==='curved embedded twin tram rails',o=>/timber sleeper/.test(o.name),c=>Math.abs(c.z-5.4));
const P=(family,p,look,fov)=>({family,p:p.toArray?.()??p,look:look.toArray?.()??look,fov});
const shellNormal=V(0,0,1).transformDirection(stoneShell.o.matrixWorld);const gp=glassTarget.o.geometry.attributes.position,ga=V(0,0,0).fromBufferAttribute(gp,0).applyMatrix4(glassTarget.o.matrixWorld),gb=V(0,0,0).fromBufferAttribute(gp,1).applyMatrix4(glassTarget.o.matrixWorld),gc=V(0,0,0).fromBufferAttribute(gp,2).applyMatrix4(glassTarget.o.matrixWorld),glassNormal=gb.clone().sub(ga).cross(gc.clone().sub(ga)).normalize();if(glassNormal.y>0)glassNormal.negate();
const poses={
 'stone-near':P('stone',[.35,3.8,7.7],[-4.05,4.0,2.9],49),
 'stone-close':P('stone',[-1.35,2.2,4.08],[-4.0,2.2,4.1],37),
 'plaster-close':P('stone',stoneShell.c.clone().addScaledVector(shellNormal,1.05).add(V(.07,.04,.02)),stoneShell.c,35),
 'arch-close':P('stone',archTarget.c.clone().add(V(2.75,.16,.04)),archTarget.c,38),
 'stone-waterline':P('stone',[-2.20,.41,4.09],[-3.72,.24,4.1],34),
 'roof-near':P('roof',[1.0,5.4,8.1],[1.1,9.04,3.2],58),
 'roof-close':P('roof',roofTarget.c.clone().add(V(.72,-.46,1.15)),roofTarget.c,36),
 'glass-close':P('roof',glassTarget.c.clone().addScaledVector(glassNormal,1.25),glassTarget.c,51),
 'rail-near':P('rail',[.25,1.05,7.8],[.85,.19,1.3],55),
 'rail-close':P('rail',railPoint.clone().add(V(.50,.22,.36)),railPoint,35),
 'sleeper-close':P('rail',sleeper.c.clone().add(V(.42,.52,.38)),sleeper.c,38)
};
const lights={neutral:[4,7,6],grazingA:[-9,2.7,4],grazingB:[5,2.2,-9]};let last={pose:'stone-close',mode:'new',light:'neutral',wet:true};
function render(name=last.pose,mode=last.mode,light=last.light,wet=last.wet){
 const q=poses[name];if(!q||!lights[light])throw Error('unknown fixed pose');last={pose:name,mode,light,wet};for(let o of root.children)o.visible=names[q.family].includes(o);
 for(let [o,v]of (mode==='base'?original:updated)){o.geometry=v.geometry;o.material=v.material}
 receipt.wetUniform.value=wet?1:0;key.position.set(...lights[light]);key.intensity=light==='neutral'?2.45:2.15;hemi.intensity=light==='neutral'?1.05:.72;fill.intensity=.55;
 renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=q.fov;cam.updateProjectionMatrix();cam.position.set(...q.p);cam.lookAt(...q.look);renderer.render(scene,cam);
 return {pose:q,mode,light,wet,stats:{...renderer.info.render}};
}
window.legacyMicro=(on)=>{receipt.microUniform.value=on?1:0;return render()};window.legacyDraw=render;window.legacyProof={seed,size,poses,railGrade:architecture.railGrade,updated:receipt.updated,uvVertices:receipt.uvVertices,roleCounts:Object.fromEntries(LEGACY_ROLES.map(r=>[r,receipt.records.filter(x=>x.role===r).length])),ownerGroups:targets.map(o=>o.name),residentTextures:[...receipt.sets].map(([role,set])=>({role,bytes:set.residentBytes,size:set.arrays.size,alpha:!!set.alphaMap})),scope:'independent exact R5 source fixture, no final scene integration, no owner artwork',ready:false};
render();legacyProof.ready=true;window.addEventListener('resize',()=>render());
