const V=(x,y,z)=>new T.Vector3(x,y,z),scene=new T.Scene(),inspectScene=new T.Scene();scene.background=new T.Color(0x071e2b);scene.fog=new T.FogExp2(0x092431,.027);inspectScene.background=new T.Color(0x13202a);
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.info.autoReset=false;document.body.appendChild(R.domElement);
const camera=new T.PerspectiveCamera(65,1,.055,150),icamera=new T.PerspectiveCamera(43,1,.01,160),root=new T.Group();scene.add(root);const art=METAWorldKit.library(),time={value:0},state=window.testState={ready:false,previewReady:false,frames:0,progress:0,error:null};
const pickRoots=[],colliders=[],windows=[],surfaces=[],motion=[];const rnd=rng(729);let body,armor,wet;
const mat=(c,r=.7,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function add(o,solid=true){pickRoots.push(o);if(solid)o.traverse(x=>{if(x.isMesh&&!x.name.includes('glass'))colliders.push(x)});return o}
function mesh(geo,material,p,name){let o=new T.Mesh(geo,material);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function box(p,m,x,y,z,w,h,d,name){const o=mesh(new T.BoxGeometry(w,h,d),m,p,name);o.position.set(x,y,z);return o}
function tube(p,m,pts,r,name,steps=30,sides=12){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>Array.isArray(a)?V(...a):a)),steps,r,sides,false),m,p,name)}
function cyl(p,m,pos,r,h,name,n=16){const o=mesh(new T.CylinderGeometry(r,r,h,n),m,p,name);o.position.copy(pos);return o}
function group(name,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);root.add(g);return g}
function batchGroup(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),bins=new Map();g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent&&!o.userData.surfaceParts){const k=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).join(',')+'|'+!!o.castShadow;const a=bins.get(k)||[];a.push(o);bins.set(k,a)}});let b=0,a=0;for(const ary of bins.values()){b+=ary.length;if(ary.length<2){a++;continue}const gs=ary.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));const geo=mergeGeometries(gs,false);gs.forEach(x=>x.dispose());if(!geo){a+=ary.length;continue}const o=new T.Mesh(geo,ary[0].material);o.name=g.name+' combined hardware';o.castShadow=ary[0].castShadow;o.receiveShadow=true;ary.forEach(x=>x.removeFromParent());g.add(o);a++}return{before:b,after:a}}
const N=window.DETAIL_SIZE||512,materials={};const manifest=[['paint','painted-steel',419],['pipe','rust-pipe',711],['grille','aged-grille',615],['mortar','mortar',278],['plaster','flaking-plaster',472],['wood','barkwood-detail',841]];
for(const [key,role,seed] of manifest){materials[key]=bakeDetail(T,role,seed,128).material;materials[key].vertexColors=false;}
materials.paint.color.setHex(0x889497);materials.pipe.color.setHex(0x9fa294);materials.grille.color.setHex(0x707979);materials.grille.clearcoat=.10;materials.pipe.clearcoat=.12;
const tilePaint=materials.paint.clone(),tilePlaster=materials.plaster.clone();tilePaint.vertexColors=true;tilePlaster.vertexColors=true;
materials.gasket=mat(0x171914,.87,.04);materials.brass=art.brass;materials.glass=makeGlass(T);materials.mineral=mat(0xd5d7be,.87,0);materials.mineral.vertexColors=false;
function transfer(dst,src){for(const k of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[k]=src[k];if(dst.isMeshPhysicalMaterial)dst.clearcoatRoughnessMap=src.clearcoatRoughnessMap;dst.bumpMap=null;dst.needsUpdate=true;}
for(const [k,v] of Object.entries({metal:'pipe',paint:'paint',rail:'grille',stone:'mortar',plaster:'plaster',wood:'wood'}))transfer(art[k],materials[v]);
art.brass.color.setHex(0x9c855e);art.brass.roughness=.46;
function buildBulkhead(){
 const length=23.2,zc=-5.3,left=-2.65;
 box(root,materials.gasket,left-.22,2.55,zc,.40,5.15,length,'left pressure shell solid');
 for(let i=0;i<4;i++){
  const z=3.4-i*5.8;
  let frame={origin:V(left,0,z+2.9),u:V(0,0,-1),v:V(0,1,0),n:V(1,0,0)},a=makeRegion(T,root,tilePaint,frame,'layered riveted left hull panel '+i),b=makeRegion(T,root,tilePlaster,frame,'flaked insulation patch '+i);
  tiles(a,b,{W:5.8,H:5.12,seed:366+i*19,role:'metal-cladding',row:[.64,1.33],width:[.86,1.69],gap:.023,wear:.04,relief:[.012,.045],depth:.055,plasterChance:.13,color:[.8,.83,.80]});for(const o of [a.finish(),b.finish()])if(o){surfaces.push(o);pickRoots.push(o)}
  const q=viewport(T,root,materials,{x:2.65,y:2.55,z,width:5.8,height:5.15,radius:i===0?2.13:2.08,seed:818+i*11});windows.push(q);add(q,false);
 }
 // Roof barrel: actual curved pressure-shell segments and arches, no fake ceiling plane.
 const rg=group('vaulted pressure roof and steel ribs');
 const curve=(z,r,shift=0)=>Array.from({length:29},(_,j)=>{const a=j*Math.PI/28;return [Math.cos(a)*2.63,4.33+Math.sin(a)*.82+shift,z]});
 for(let i=0;i<9;i++){const z=6.2-i*2.9;tube(rg,materials.pipe,curve(z,1),.102,'curved hull rib',40,12)}
 for(let i=0;i<8;i++){let z=6.2-i*2.9;const pts=[],uv=[],ix=[],rows=26;for(let j=0;j<=rows;j++){let a=j*Math.PI/rows;for(let k=0;k<2;k++){pts.push(Math.cos(a)*2.66,4.33+Math.sin(a)*.84,z-k*2.9);uv.push(j/rows*3.1,k*1.9)}}for(let j=0;j<rows;j++){let k=j*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=materials.paint.clone();m.side=T.DoubleSide;m.vertexColors=false;const o=mesh(g,m,rg,'curved steel roof panel');o.material=materials.paint;o.material.side=T.DoubleSide;}
 add(rg,false);
 // Rigid steel grating above a recessed wet trough. Bars instanced and genuine slots open.
 const fg=group('perforated grated walkway and wet steel edging'),barMat=materials.grille;
 const long=[],cross=[];for(let bay=0;bay<17;bay++){let z=5.65-bay*1.36;for(let i=0;i<25;i++)long.push([-2.37+i*.156,.063,z]);for(let k=0;k<11;k++)cross.push([-.46,.082,z-.61+k*.122]);}
 const mk=(arr,geo,name)=>{const im=new T.InstancedMesh(geo,barMat,arr.length),d=new T.Object3D();arr.forEach((p,i)=>{d.position.set(...p);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,new T.Color().setHSL(.07+rnd()*.04,.10+rnd()*.15,.48+rnd()*.25))});im.name=name;im.castShadow=true;im.receiveShadow=true;fg.add(im);return im};
 const l=mk(long,new T.BoxGeometry(.034,.095,1.30),'load-bearing longitudinal steel grate bars'),c=mk(cross,new T.BoxGeometry(3.93,.045,.035),'cross bars with actual open gaps');let edges=0;for(let bay=0;bay<17;bay++){let z=5.65-bay*1.36;for(const x of [-2.43,1.52]){box(fg,materials.pipe,x,.066,z,.09,.10,1.35,'raised grated-floor edge');edges++;}box(fg,materials.pipe,-.46,.067,z-.67,3.96,.085,.065,'grate transverse seam');}
 box(root,materials.pipe,1.98,-.025,-5.4,1.36,.18,23.3,'solid service walk near viewport');box(root,materials.pipe,-2.53,-.04,-5.4,.24,.20,23.3,'wall service edge');
 add(fg,false);state.grate={longBars:long.length,crossBars:cross.length,edges,openSlots:true};
 const shader={uniforms:{color:{value:new T.Color(0x17242a)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time},vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 p;void main(){p=position.xy;vUv=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;uniform float time;varying vec4 vUv;varying vec2 p;void main(){vec2 q=vUv.xy/vUv.w;q+=.0017*vec2(sin(p.x*13.+time*.8),cos(p.y*8.-time*.6));vec3 c=mix(color,texture2D(tDiffuse,clamp(q,0.,1.)).rgb,.46);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`};
 wet=new Reflector(new T.PlaneGeometry(5.2,23.3),{color:0x12272c,textureWidth:384,textureHeight:384,multisample:0,clipBias:.002,shader});wet.name='real reflected recessed water below walkway';wet.rotation.x=-Math.PI/2;wet.position.set(0,-.051,-5.4);root.add(wet);
 // Guard rail with true uprights, collars, junction bolts and a slightly undulating rail.
 const rail=group('rusted guardrails at pressure windows');
 for(let i=0;i<14;i++){let z=5.65-i*1.64,x=1.68+.018*Math.sin(i*.71);let t=cyl(rail,materials.pipe,V(x,.61,z),.045,1.12,'rusted baluster',12);let b=cyl(rail,materials.grille,V(x,.12,z),.105,.05,'foot flange',16);for(const dz of [-.065,.065]){let v=cyl(rail,materials.brass,V(x,.16,z+dz),.017,.035,'flange bolt',6)}}
 for(let y of [.49,1.13])tube(rail,materials.pipe,Array.from({length:15},(_,i)=>[1.68+.02*Math.sin(i*.61),y+.012*Math.cos(i*.56),5.85-i*1.53]),.043,'continuous rust-streaked handrail',72,12);add(rail,true);
 // Many overhead pipes, flanges, coupling rings and loose electrical cable loops.
 const pipes=group('overhead pipe runs, clamp collars and cable wiring');
 for(let i=0;i<4;i++){let x=-1.89+i*.58,y=4.12+(.1*Math.sin(i));let path=[[x,y,6.0],[x+.08,y-.17,2],[x-.07,y+.05,-5],[x+.12,y-.09,-12],[x,y,-17.5]];tube(pipes,i===1?materials.grille:materials.pipe,path,.155+i*.032,'large corroded overhead pipe',72,18);
 for(let j=0;j<8;j++){let z=4.5-j*2.85;let o=mesh(new T.TorusGeometry(.19+i*.032,.022,8,32),materials.grille,pipes,'pipe gasketed coupling flange');o.position.set(x,y-.05,z);for(let k=0;k<4;k++){let a=k*Math.PI/2;let b=cyl(pipes,materials.brass,V(x+Math.cos(a)*(.2+i*.032),y-.05+Math.sin(a)*(.2+i*.032),z),.025,.09,'pipe flange bolt',6);b.rotation.x=Math.PI/2;}}
 }
 for(let i=0;i<8;i++){let z=4.2-i*2.65;let g=group('subtle supported cable loop '+i,-1.92,4.30,z);tube(g,materials.gasket,[[0,0,0],[.35,-.42,.12],[.68,-.54,.45],[.91,-.28,.66],[1.06,0,.84]],.041,'rubber insulated cable',22,8);motion.push(t=>{g.rotation.z=.012*Math.sin(t*.51+i)});add(g,false)}
 for(let i=0;i<3;i++){let x=-2.04+i*.16;tube(pipes,materials.gasket,[[x,.13,6],[x+.17,.16,3],[x-.12,.13,0],[x+.1,.15,-4],[x-.05,.13,-11]],.055+i*.014,'deck cable anchored to left wall',55,11)}
 add(pipes,false);
 return{roof:rg,floor:fg,rail,pipes};
}
function makeGauge(g,x,y,z,r){
 const bg=mesh(new T.CylinderGeometry(r+.034,r+.034,.075,36),materials.brass,g,'copper gauge bezel');bg.rotation.z=Math.PI/2;bg.position.set(x,y,z);
 const inner=mesh(new T.CircleGeometry(r-.018,40),mat(0xd7c7a5,.89),g,'aged ivory gauge dial');inner.rotation.y=Math.PI/2;inner.position.set(x+.043,y,z);
 for(let k=0;k<18;k++){const a=(k/17)*Math.PI*1.48+.78;let o=box(g,materials.gasket,x+.047,y+Math.sin(a)*r*.78,z+Math.cos(a)*r*.78,.011,.035,.012,'radial gauge tick');o.rotation.x=a-Math.PI/2}
 const nd=box(g,mat(0x3e2017,.73),x+.052,y+.018,z,.014,.19,.025,'gauge needle');nd.rotation.x=.77;motion.push(t=>{nd.rotation.x=.78+.055*Math.sin(t*.74+z)});
}
function fixtures(){
 const panels=group('left instrument bank');for(let j=0;j<6;j++){let z=4.8-j*3.5;let g=new T.Group();g.name='instrument cabinet '+j;panels.add(g);box(g,materials.paint,-2.43,2.02,z,.37,1.27,.78,'watertight instrument cabinet block');box(g,materials.grille,-2.217,2.02,z,.062,1.19,.72,'weathered inset panel');makeGauge(g,-2.17,2.34,z-.167,.13);makeGauge(g,-2.17,2.28,z+.165,.145);for(let i=0;i<3;i++){let b=box(g,materials.grille,-2.13,1.77,z-.22+i*.22,.08,.16,.12,'worn switch block');let x=cyl(g,materials.brass,V(-2.06,1.77,z-.22+i*.22),.027,.045,'switch brass contact');x.rotation.z=Math.PI/2;}}
 add(panels,true);
 // Original pressure hatch, with local illumination around door frame.
 box(root,materials.paint,0,2.54,-17.15,5.3,5.13,.32,'sealed aft bulkhead');const door=METAWorldKit.pressureDoor(root,art,0,2.16,-16.91,1.38);add(door,true);
 // Worn maintenance trolley, solid frame and folded hanging cloth under amber lamp.
 const cart=group('working maintenance trolley',.95,.0,-4.4);box(cart,materials.pipe,0,.29,0,.60,.18,1.02,'trolley iron platform');box(cart,materials.paint,0,.72,0,.52,.70,.84,'worn tool cabinet');for(let x of [-.30,.30])for(let z of [-.46,.46]){cyl(cart,materials.grille,V(x,.12,z),.10,.11,'trolley roller').rotation.z=Math.PI/2;tube(cart,materials.pipe,[[x,.30,z],[x,1.19,z]],.035,'trolley vertical support',8,8)}
 for(let y of [.79,1.14])box(cart,materials.pipe,0,y,.47,.59,.05,.045,'trolley handle rail');
 const clothG=new T.PlaneGeometry(.53,.79,22,28),p=clothG.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i);p.setXYZ(i,x,y,Math.sin(x*27)*.026+Math.cos(y*14+x*3)*.017)}clothG.computeVertexNormals();let cm=materials.wood.clone();cm.side=T.DoubleSide;cm.color.setHex(0x95836c);let cloth=mesh(clothG,cm,cart,'folded hanging service canvas');cloth.position.set(0,.79,.505);motion.push(t=>{cloth.rotation.y=.022*Math.sin(t*.45)});add(cart,true);
 return{panels,door,cart}
}
function lamp(x,y,z,seed){
 const g=group('caged amber work lamp '+seed,x,y,z);box(g,materials.pipe,-.06,0,0,.13,.31,.18,'wall lamp mount');
 let back=cyl(g,materials.brass,V(.15,0,0),.144,.31,'lantern cage metal collar');back.rotation.z=Math.PI/2;
 // emissive frosted luminous core inside real cage.
 let glass=mesh(new T.CapsuleGeometry(.12,.27,5,12),new T.MeshStandardMaterial({color:0xfbb06a,emissive:0xff893a,emissiveIntensity:3.2,roughness:.28}),g,'amber glass luminous core');glass.position.set(.27,0,0);
 for(let i=0;i<7;i++){let a=i*2*Math.PI/7;tube(g,materials.brass,[[.27+.14*Math.cos(a),-.25,.14*Math.sin(a)],[.27+.155*Math.cos(a),0,.155*Math.sin(a)],[.27+.14*Math.cos(a),.25,.14*Math.sin(a)]],.014,'cage rib',12,6)}
 for(let y0 of [-.25,.25]){let ring=mesh(new T.TorusGeometry(.147,.027,8,28),materials.brass,g,'lamp retaining cage collar');ring.rotation.x=Math.PI/2;ring.position.set(.27,y0,0)}
 const light=new T.PointLight(0xffa25c,20,4.7,1.7);light.position.set(.38,0,0);g.add(light);motion.push(t=>{light.intensity=20*(.94+.055*Math.sin(t*.71+seed));});add(g,false);return g;
}
function ocean(){
 // Source creature from the approved original art kit; preserves its native body update.
 const sea=new T.Group();sea.name='deep ocean beyond window';sea.position.set(0,3.2,0);scene.add(sea);
 body=METAWorldKit.creature(sea,art,22);armor=attachAbyssArmor(T,body,{seed:22,profile:'basalt'});body.root.scale.setScalar(2.32);body.root.position.set(20.0,2.2,-8.5);const core=body.root.children.find(o=>o.isMesh&&o.geometry?.type==='SphereGeometry');for(const side of [-1,1]){const eye=mesh(new T.SphereGeometry(.065,18,10),new T.MeshStandardMaterial({color:0x4599ba,emissive:0x36bbff,emissiveIntensity:3.4,roughness:.24}),core,'original bioluminescent paired sensory organ');eye.position.set(-.485,.065,side*.176);eye.scale.set(.7,.62,1);eye.castShadow=false;}body.root.traverse(o=>{if(o.isMesh&&o.userData.scutes)o.material.emissiveIntensity=.36});
 let seabed=new T.PlaneGeometry(58,72,56,56),p=seabed.attributes.position;for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i);p.setZ(i,Math.sin(a*.21+b*.31)*1.25+Math.sin(a*.67-b*.39)*.49)}seabed.computeVertexNormals();
 let ground=mesh(seabed,mat(0x122c39,.88),sea,'ocean seabed contours');ground.rotation.x=-Math.PI/2;ground.position.set(23,-9,-8);
 // Jagged original rock spires with real triangulated relief.
 for(let i=0;i<30;i++){let x=14+rnd()*29,z=-33+rnd()*61,y=-6.1,h=1.8+rnd()*6.5;
  let g=new T.CylinderGeometry(.13+rnd()*.38,.65+rnd()*1.35,h,9,9),a=g.attributes.position;for(let k=0;k<a.count;k++){let q=.80+.19*Math.sin(k*2.41+i);a.setXYZ(k,a.getX(k)*q+.18*Math.sin(a.getY(k)*1.3),a.getY(k)+.12*Math.sin(k*1.7+i),a.getZ(k)*q+.14*Math.cos(a.getY(k)*1.7))}g.computeVertexNormals();let o=mesh(g,mat(0x102934,.94),sea,'deep rock silhouette');o.position.set(x,y+h*.5,z);o.rotation.z=(rnd()-.5)*.22;o.castShadow=false;}
 const cloud=new Float32Array(1550*3);for(let i=0;i<cloud.length;i+=3){cloud[i]=3.9+rnd()*39;cloud[i+1]=-6+rnd()*18;cloud[i+2]=-30+rnd()*54}const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(cloud,3));const pts=new T.Points(q,new T.PointsMaterial({color:0x78c2d6,size:.038,transparent:true,opacity:.38,depthWrite:false}));sea.add(pts);motion.push(t=>{pts.position.set(.19*Math.sin(t*.2),.32*Math.sin(t*.23),.24*Math.cos(t*.14));body.update(t);body.root.position.x=20+.55*Math.sin(t*.13);body.root.position.z=-8.5+.45*Math.cos(t*.15);});
 // Distant bioluminescent outline and scattering from ocean illumination.
 const rim=new T.DirectionalLight(0x77cfef,.95);rim.position.set(17,13,7);scene.add(rim);
 const blue=new T.PointLight(0x2ea7dc,55,25,1.8);blue.position.set(17.0,6.2,-7.5);scene.add(blue);
 return sea;
}
const geometry=buildBulkhead(),fix=fixtures(),sea=ocean();for(let [x,y,z,s] of [[-2.24,3.9,4.25,1],[-2.24,3.9,-3.35,2],[-2.24,3.9,-10.7,3],[-.65,3.55,-16.8,4]])lamp(x,y,z,s);
// A dim neutral/cold reflection field restores the readability of rough wet metal.
const ec=document.createElement('canvas');ec.width=128;ec.height=64;const ctx=ec.getContext('2d'),edata=ctx.createImageData(128,64);
for(let j=0;j<64;j++)for(let i=0;i<128;i++){const u=i/128,v=j/64,q=(4*(u-.65))**2+(3.4*(v-.32))**2,c=Math.exp(-q*2.7),w=Math.exp(-((u-.18)**2*46+(v-.38)**2*34)),k=(j*128+i)*4;edata.data.set([Math.min(255,32+42*c+72*w),Math.min(255,39+77*c+39*w),Math.min(255,44+96*c+13*w),255],k);}ctx.putImageData(edata,0,0);const et=new T.CanvasTexture(ec);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;const pm=new T.PMREMGenerator(R);scene.environment=pm.fromEquirectangular(et).texture;et.dispose();pm.dispose();for(const m of [...Object.values(materials),...Object.values(art),tilePaint,tilePlaster])if(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)m.envMapIntensity=.52;
scene.add(new T.HemisphereLight(0x779fae,0x30251e,.91));
for(const z of [3.5,-2.4,-8.3]){const windowScatter=new T.PointLight(0x78b8cf,21,5.2,1.63);windowScatter.position.set(2.05,3.15,z);scene.add(windowScatter);}
const warm=new T.SpotLight(0xffa468,138,7.5,.49,.8,1.65);warm.position.set(-1.8,3.9,4.0);warm.target.position.set(-1.3,.04,2.0);warm.castShadow=true;warm.shadow.mapSize.set(512,512);warm.shadow.bias=-.0003;warm.shadow.normalBias=.02;scene.add(warm,warm.target);
const cold=new T.SpotLight(0x5dbde7,410,14,.60,.82,1.72);cold.position.set(8.2,5.2,2.7);cold.target.position.set(1.25,.1,1.1);cold.castShadow=true;cold.shadow.mapSize.set(512,512);cold.shadow.bias=-.0002;scene.add(cold,cold.target);
inspectScene.add(new T.HemisphereLight(0xdbedf7,0x4b4036,1.85));const ins=new T.DirectionalLight(0xffe3b5,3.0);ins.position.set(5,6,7);inspectScene.add(ins);let rim=new T.DirectionalLight(0x75cfff,1.1);rim.position.set(-5,3,-4);inspectScene.add(rim);
root.updateMatrixWorld(true);for(const o of colliders)o.userData.aabb=new T.Box3().setFromObject(o);
let staticBatch={before:0,after:0};for(const g of [geometry.roof,geometry.rail,geometry.pipes,fix.panels,fix.door]){let b=batchGroup(g);staticBatch.before+=b.before;staticBatch.after+=b.after}
state.staticBatch=staticBatch;state.armor=armor;state.windows=windows.map(g=>({radius:g.userData.viewport.r,bolts:g.userData.viewport.bolts,washers:g.userData.viewport.washers,accretions:g.userData.viewport.accretions}));
state.plates=surfaces.map(topology);
const camPos=V(-.68,1.74,5.55);let yaw=.49,pitch=.025,goal=null,lastTime=0,frozen=false,inspect=null,down=null,pinch=0;const touches=new Map(),ray=new T.Raycaster();
function collision(p){if(p.x<-1.50||p.x>1.20||p.z<-15.4||p.z>6.0||p.y<1.35||p.y>2.9)return true;for(const o of colliders){let b=o.userData.aabb;if(b&&p.x+.24>b.min.x&&p.x-.24<b.max.x&&p.z+.24>b.min.z&&p.z-.24<b.max.z&&p.y+.24>b.min.y&&p.y-.88<b.max.y)return true}return false}
function route(){let hits=0;for(let i=0;i<=440;i++)if(collision(V(-.57,1.74,5.55-i*.046)))hits++;return{samples:441,collisionHits:hits,scope:'conservative camera cylinder vs original and added rigid prop AABBs'}}
state.route=route();
function look(){camera.position.copy(camPos);camera.lookAt(camPos.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))))}
function pickRoot(o){while(o){if(pickRoots.includes(o)||o.userData.surfaceParts)return o;o=o.parent}return null}
function startInspect(hit){let src=pickRoot(hit.object);if(!src)return false;let obj,name=src.name;
 if(src.userData.surfaceParts){let ext=extractPlate(T,src,hit.faceIndex);if(!ext)return false;obj=ext.mesh;obj.applyMatrix4(src.matrixWorld)}else{obj=src.clone(true);obj.applyMatrix4(src.parent.matrixWorld)}
 const saved={pos:camPos.clone(),yaw,pitch,goal:goal?.clone()??null,time:lastTime},bb=new T.Box3().setFromObject(obj),center=bb.getCenter(V(0,0,0)),rad=bb.getSize(V(0,0,0)).length();obj.position.sub(center);inspectScene.add(obj);inspect={obj,name,saved,angle:.65,el:.18,dist:Math.max(.4,rad*1.45),min:Math.max(.13,rad*.25)};state.inspect=name;return true}
function exitInspect(){if(!inspect)return;inspectScene.remove(inspect.obj);camPos.copy(inspect.saved.pos);yaw=inspect.saved.yaw;pitch=inspect.saved.pitch;goal=inspect.saved.goal;lastTime=inspect.saved.time;inspect=null;state.inspect=null;look()}
function tap(x,y){if(inspect){exitInspect();return}ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);let hits=ray.intersectObjects([...pickRoots],true);if(hits.length&&startInspect(hits[0]))return;let v=V(0,0,0);if(ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),v)){v.x=T.MathUtils.clamp(v.x,-1.35,1);v.z=T.MathUtils.clamp(v.z,-15.2,5.8);v.y=camPos.y;goal=v}}
function resize(){R.setSize(innerWidth,innerHeight);camera.aspect=icamera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?78:64;camera.updateProjectionMatrix();icamera.updateProjectionMatrix()}resize();addEventListener('resize',resize);
const cv=R.domElement;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY,t:performance.now()}});cv.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;let old=touches.get(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){let [a,b]=touches.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*pinch/d,inspect.min,50);else if(pinch&&!inspect){let q=camPos.clone().addScaledVector(V(Math.sin(yaw),0,-Math.cos(yaw)),-(e.clientY-old[1])*.019);if(!collision(q))camPos.copy(q)}pinch=d;return}if(inspect){inspect.angle+=(e.clientX-old[0])*.008;inspect.el=T.MathUtils.clamp(inspect.el+(e.clientY-old[1])*.006,-1.25,1.25)}else{yaw-=(e.clientX-old[0])*.0048;pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.0036,-1.2,1.2);look()}});cv.addEventListener('pointerup',e=>{let single=touches.size===1;touches.delete(e.pointerId);pinch=0;if(single&&down&&performance.now()-down.t<280&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8)tap(e.clientX,e.clientY)});cv.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);pinch=0});cv.addEventListener('wheel',e=>{e.preventDefault();if(inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*Math.exp(e.deltaY*.001),inspect.min,50);else{let q=camPos.clone().addScaledVector(V(Math.sin(yaw),0,-Math.cos(yaw)),e.deltaY*.004);if(!collision(q))camPos.copy(q)}},{passive:false});
const keys=new Set();addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key==='Escape')exitInspect()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function draw(t,dt=0){R.info.reset();if(inspect){icamera.position.set(Math.cos(inspect.angle)*Math.cos(inspect.el)*inspect.dist,Math.sin(inspect.el)*inspect.dist,Math.sin(inspect.angle)*Math.cos(inspect.el)*inspect.dist);icamera.lookAt(0,0,0);R.render(inspectScene,icamera);state.frames++;return}
 lastTime=t;time.value=t;for(const f of motion)f(t);if(dt){let v=V(0,0,0),f=V(Math.sin(yaw),0,-Math.cos(yaw));if(goal){let q=goal.clone().sub(camPos);if(q.length()<.05)goal=null;else v.add(q.normalize().multiplyScalar(dt*1.3))}if(keys.has('w')||keys.has('arrowup'))v.addScaledVector(f,dt*2);if(keys.has('s')||keys.has('arrowdown'))v.addScaledVector(f,-dt*2);if(keys.has('a'))v.addScaledVector(V(f.z,0,-f.x),dt*1.4);if(keys.has('d'))v.addScaledVector(V(-f.z,0,f.x),dt*1.4);let trial=camPos.clone().add(v);if(!collision(trial))camPos.copy(trial);else goal=null}look();R.render(scene,camera);state.frames++;
}
let then=performance.now(),t0=then;function tick(now){requestAnimationFrame(tick);let dt=Math.min(.06,(now-then)/1000);then=now;if(!frozen)draw(inspect?lastTime:(now-t0)/1000,dt)}state.previewReady=true;requestAnimationFrame(tick);
window.pose=(t,xyz,angles)=>{frozen=true;exitInspect();camPos.set(...xyz);yaw=angles[0];pitch=angles[1];draw(t,0);return{calls:R.info.render.calls,triangles:R.info.render.triangles,colliding:collision(camPos)}};
window.cameraState=()=>({pos:camPos.toArray(),yaw,pitch,inspect:state.inspect,dist:inspect?.dist??null});window.resizeTest=resize;window.inspectPose=(a,e,d)=>{if(!inspect)return null;inspect.angle=a;inspect.el=e;inspect.dist=d;draw(lastTime);return state.inspect};window.exitInspectTest=()=>{exitInspect();draw(lastTime);return cameraState()};window.resume=()=>frozen=false;
window.probeTap=(x,y)=>{ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const h=ray.intersectObjects(pickRoots,true);return h.length?pickRoot(h[0].object)?.name:null};
window.apertureProof=()=>{let result=[];for(const q of windows){q.updateMatrixWorld(true);let {r,wall,glass}=q.userData.viewport;let misses=0,hits=0,outside=0;for(let j=0;j<96;j++){let a=j*2*Math.PI/96,rr=r*.91*Math.sqrt((j+.5)/96),p=q.localToWorld(V(rr*Math.cos(a),rr*Math.sin(a),1.0)),d=V(0,0,-1).transformDirection(q.matrixWorld);ray.set(p,d);if(ray.intersectObject(wall,false).length)misses++;if(ray.intersectObject(glass,false).length)hits++;let po=q.localToWorld(V((r+.19)*Math.cos(a),(r+.19)*Math.sin(a),1));ray.set(po,d);if(ray.intersectObject(wall,false).length)outside++}result.push({name:q.name,insideOpaqueHits:misses,insideGlassHits:hits,outsideWallHits:outside,samples:96})}return result};
window.motionSample=t=>{body.update(t);let a=[];body.root.traverse(o=>{if(o===body.root||o.name==='crown membrane branch'||o.geometry?.type==='SphereGeometry')a.push([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()])});return a};
const jobs=manifest.map(([key,role,seed])=>({key,role,seed,size:N===768||key==='pipe'||key==='paint'?768:512}));state.finalSizes={};
function install(job,arrays){let base=materials[job.key],next=makeDetailMaterial(T,job.role,arrays,job.size).material,old=[base.map,base.normalMap,base.roughnessMap];transfer(base,next);if(job.key==='paint')transfer(tilePaint,next);if(job.key==='plaster')transfer(tilePlaster,next);for(const [k,v] of Object.entries({metal:'pipe',paint:'paint',rail:'grille',stone:'mortar',plaster:'plaster',wood:'wood'}))if(v===job.key)transfer(art[k],next);old.forEach(x=>x?.dispose());next.dispose();state.finalSizes[job.key]=job.size;state.progress++;if(state.progress===jobs.length)state.ready=true}
let w;function fallback(i){if(i>=jobs.length)return;try{let j=jobs[i],d=bakeDetail(T,j.role,j.seed,j.size);install(j,d.arrays);d.material.dispose();setTimeout(()=>fallback(i+1),10)}catch(e){state.error=e.message;console.error(e)}}try{w=new Worker(URL.createObjectURL(new Blob([window.DETAIL_WORKER],{type:'text/javascript'})));w.onmessage=e=>{if(e.data.error){w.terminate();fallback(state.progress);return}install(e.data.job,e.data.arrays);if(state.ready)w.terminate();else w.postMessage(jobs[state.progress])};w.onerror=()=>{w.terminate();fallback(state.progress)};w.postMessage(jobs[0])}catch(e){fallback(0)}
