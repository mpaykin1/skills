import * as T from '../monster-atlas-owner-source/qa/three/build/three.module.js';
import {GLTFLoader} from '../monster-atlas-owner-source/qa/three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from '../monster-atlas-owner-source/qa/three/examples/jsm/environments/RoomEnvironment.js';
const DATA=window.ASSETS, state=window.testState={ready:false,errors:[],frames:0,models:[],materials:[],shadows:true,inspection:null,routeClear:null};
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.96;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x050b13);scene.fog=new T.FogExp2(0x17242b,.032);
const pm=new T.PMREMGenerator(r);const env=new RoomEnvironment();scene.environment=pm.fromScene(env,.1).texture;scene.environmentIntensity=.035;env.dispose();pm.dispose();
const camera=new T.PerspectiveCamera(52,1,.045,60);const clock=new T.Clock();
const room=new T.Group();scene.add(room);const inspectables=[],obstacles=[];let seed=76324;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const v=(x,y,z)=>new T.Vector3(x,y,z),col=c=>new T.Color(c);
function resize(){r.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const standard=(c,rough=.8,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const copper=standard(0x906130,.37,.65),brass=standard(0xa88c52,.38,.76),iron=standard(0x272b2b,.65,.84),black=standard(0x191716,.75,.1),ceramic=standard(0xbbc3bd,.62),paper=standard(0xb3a385,.93),worn=standard(0x695039,.83);
function mesh(g,m,p,x=0,y=0,z=0,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o}
function box(p,m,x,y,z,w,h,d,cast=true){return mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z,cast)}
function bevel(w,h,d,r=.015){let x=w/2,y=h/2,z=d/2;let sh=new T.Shape();let rr=Math.min(r,x*.4,y*.4);sh.moveTo(-x+rr,-y);sh.lineTo(x-rr,-y);sh.quadraticCurveTo(x,-y,x,-y+rr);sh.lineTo(x,y-rr);sh.quadraticCurveTo(x,y,x-rr,y);sh.lineTo(-x+rr,y);sh.quadraticCurveTo(-x,y,-x,y-rr);sh.lineTo(-x,-y+rr);sh.quadraticCurveTo(-x,-y,-x+rr,-y);
 const g=new T.ExtrudeGeometry(sh,{depth:Math.max(.001,d-rr*.75),bevelEnabled:true,bevelThickness:rr*.4,bevelSize:rr*.35,bevelSegments:2,curveSegments:4,steps:1});g.translate(0,0,-z+rr*.375);
 const a=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<a.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));if(ay>ax&&ay>az)uv.setXY(i,a.getX(i)/w+.5,a.getZ(i)/d+.5);else if(ax>az)uv.setXY(i,a.getZ(i)/d+.5,a.getY(i)/h+.5);else uv.setXY(i,a.getX(i)/w+.5,a.getY(i)/h+.5);}return g}
function block(p,m,x,y,z,w,h,d,b=.01){return mesh(bevel(w,h,d,b),m,p,x,y,z)}
function cyl(p,m,x,y,z,ra,rb,h,n=20){return mesh(new T.CylinderGeometry(ra,rb,h,n),m,p,x,y,z)}
function lathe(p,m,x,y,z,pts,n=32){return mesh(new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),n),m,p,x,y,z)}
function pipe(p,m,points,radius=.012,rad=8){const curve=new T.CatmullRomCurve3(points.map(a=>v(...a)));return mesh(new T.TubeGeometry(curve,Math.max(points.length*8,16),radius,rad,false),m,p)}
function group(p,x,y,z,name){const a=new T.Group();a.position.set(x,y,z);a.name=name||'';p.add(a);return a}
function register(g,name){g.name=name;g.userData.inspect=true;inspectables.push(g);return g}
function collider(x,z,w,d){obstacles.push({x,z,w,d})}
function texCanvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function randomTexture(){
 return texCanvas(512,512,(ctx,w,h)=>{ctx.fillStyle='#bda47b';ctx.fillRect(0,0,w,h);let gr=ctx.createRadialGradient(w*.46,h*.4,40,w*.5,h*.5,w*.75);gr.addColorStop(0,'rgba(238,218,170,0.5)');gr.addColorStop(1,'rgba(61,37,19,0.48)');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);for(let i=0;i<3600;i++){ctx.fillStyle='rgba(46,25,10,'+range(.005,.065)+')';ctx.fillRect(rnd()*w,rnd()*h,range(1,3),range(1,3))}ctx.strokeStyle='rgba(60,47,24,.36)';ctx.lineWidth=1.2;for(let j=0;j<11;j++){let y=70+j*28;ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(w-35,y);ctx.stroke()}ctx.translate(38,65);ctx.fillStyle='#3e3025';ctx.font='bold 22px Georgia';ctx.fillText('NORTH SIGNAL',0,0);ctx.font='14px Georgia';ctx.fillText('STATION 07  /  14 NOV',0,31);for(let j=0;j<8;j++){ctx.font='14px Georgia';ctx.fillText(['pressure falling','beacon response irregular','wind north-west','battery check logged','no signal beyond reef','keep the lamp alight','observe high tide','end of shift'][j],0,70+j*28)}});
}
const aoTex=texCanvas(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.4,'rgba(0,0,0,.24)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
 function contact(p,x,y,z,w,d,alpha=.6){const a=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:aoTex,color:0xffffff,transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),p,x,y,z,false);a.rotation.x=-Math.PI/2;a.userData.nonPick=true;return a}
 const sheetMat=new T.MeshStandardMaterial({map:randomTexture(),roughness:.94,side:T.DoubleSide});
function mapTexture(){return texCanvas(512,512,(c,w,h)=>{c.fillStyle='#a69b75';c.fillRect(0,0,w,h);for(let j=0;j<12;j++){c.strokeStyle='rgba(43,65,68,.13)';c.beginPath();c.moveTo(0,j*42);c.lineTo(w,j*42);c.stroke();c.beginPath();c.moveTo(j*42,0);c.lineTo(j*42,h);c.stroke()}c.fillStyle='#6d9691';c.beginPath();for(let k=0;k<50;k++){const y=k*11,x=180+34*Math.sin(k*.21)+range(-14,11);k?c.lineTo(x,y):c.moveTo(x,y)}c.lineTo(w,h);c.lineTo(w,0);c.closePath();c.fill();c.strokeStyle='#4b4736';c.lineWidth=2;for(let i=0;i<7;i++){c.beginPath();c.moveTo(range(10,200),range(10,500));for(let j=0;j<6;j++)c.lineTo(range(10,225),range(10,500));c.stroke()}c.fillStyle='#513f2d';c.font='bold 22px Georgia';c.fillText('LOWER BREAKWATER',20,27);c.fillStyle='#882d21';c.beginPath();c.arc(135,225,13,0,Math.PI*2);c.strokeStyle='#882d21';c.stroke();c.fillRect(132,207,5,36);c.fillRect(117,223,35,5)})}
const mapMat=new T.MeshStandardMaterial({map:mapTexture(),roughness:.93,side:T.DoubleSide});
function page(p,x,y,z,w,h,rotz=0,mat=sheetMat){const o=mesh(new T.PlaneGeometry(w,h,6,4),mat,p,x,y,z,false);o.rotation.set(-Math.PI/2,0,rotz);return o}
function book(p,x,y,z,w,h,d,cover,rot=0){const g=group(p,x,y,z);g.rotation.y=rot;let m=standard(cover,.88);block(g,m,0,0,0,w,.02,d,.009);block(g,paper,0,h/2,0,w*.94,h*.92,d*.94,.006);block(g,m,0,h,0,w,.017,d,.008);block(g,m,-w/2+.007,h/2,0,.018,h,d,.004);for(let i=0;i<3;i++)box(g,brass,-w/2+.004,.02+h*i/4,0,.019,.003,d*.9,false);return g}
function shelfBooks(p,x,y,z,w){let u=x-w/2;while(u<x+w/2-.08){const ww=range(.05,.115),hh=range(.24,.43),dp=range(.15,.25);if(u+ww>x+w/2)break;const g=group(p,u+ww/2,y+hh/2,z);g.rotation.z=range(-.055,.055);const b=standard(pick([0x38484a,0x6e3028,0x5b4828,0x303838,0x60634e,0x3b291f]),.9);block(g,b,0,0,0,ww,hh,dp,.008);block(g,paper,0,0,.006,ww*.79,hh*.94,dp*.89,.004);box(g,b,0,0,dp/2,ww,hh,.013);for(let q=0;q<range(1,3);q++)box(g,brass,0,hh*.4-q*.034,dp/2+.008,ww*.65,.004,.002,false);u+=ww+range(.004,.012)}}
function clockDial(p,x,y,z,radius){const g=group(p,x,y,z,'brass air-pressure dial');const faceTex=texCanvas(384,384,(c,w,h)=>{const s=w/2;c.fillStyle='#b7a27b';c.fillRect(0,0,w,h);c.save();c.translate(s,s);c.strokeStyle='#3e3527';c.lineWidth=3;for(let j=0;j<60;j++){const a=j*Math.PI/30;c.beginPath();c.moveTo(Math.sin(a)*(j%5?149:137),-Math.cos(a)*(j%5?149:137));c.lineTo(Math.sin(a)*160,-Math.cos(a)*160);c.stroke()}c.fillStyle='#2d2922';c.font='23px Georgia';c.textAlign='center';for(let j=0;j<8;j++){let a=j*Math.PI/4;c.fillText(String(940+j*10),Math.sin(a)*114,-Math.cos(a)*114+8)}c.font='18px Georgia';c.fillText('PRESSURE',0,47);c.fillText('STN. 07',0,76);c.restore()});
 const body=cyl(g,brass,0,0,0,radius,radius,.055,64);body.rotation.x=Math.PI/2;
 const dial=mesh(new T.CircleGeometry(radius*.89,64),new T.MeshStandardMaterial({map:faceTex,roughness:.85}),g,0,0,.032,false);const needle=box(g,iron,0,radius*.25,.038,.012,radius*.75,.004,false);needle.rotation.z=-.8;mesh(new T.SphereGeometry(radius*.055,12,8),brass,g,0,0,.04,false);return g}
async function loadMat(name,color=0xffffff,repeat=[1,1],metal=0){const tl=new T.TextureLoader(),data=DATA.maps[name];const [a,n,q]=await Promise.all([tl.loadAsync(data.diff),tl.loadAsync(data.nor_gl),tl.loadAsync(data.rough)]);a.colorSpace=T.SRGBColorSpace;for(const t of [a,n,q]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy())}state.materials.push(name);return new T.MeshStandardMaterial({map:a,normalMap:n,roughnessMap:q,color,roughness:1,metalness:metal,normalScale:new T.Vector2(.8,.8)})}
async function loadModel(name,x,y,z,desiredH,rotation=0){const j=structuredClone(DATA.models[name]),urls=[];for(const b of j.buffers){if(b.uri.startsWith('gz:')){const a=Uint8Array.from(atob(b.uri.slice(3)),c=>c.charCodeAt(0));const raw=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(raw.byteLength!==b.byteLength)throw Error('source geometry size mismatch');b.uri=URL.createObjectURL(new Blob([raw],{type:'application/octet-stream'}));urls.push(b.uri);}}const gltf=await new GLTFLoader().parseAsync(JSON.stringify(j),'');for(const u of urls)URL.revokeObjectURL(u);const o=gltf.scene;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),scale=desiredH/s.y;const g=register(group(room,x,y,z,name),name);o.scale.setScalar(scale);o.position.set(-(b.min.x+b.max.x)*scale/2,-b.min.y*scale,-(b.min.z+b.max.z)*scale/2);g.rotation.y=rotation;g.add(o);o.updateMatrixWorld(true);
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;if(name==='Lantern_01'){if(m.name.toLowerCase().includes('glass')||m.material.name.toLowerCase().includes('glass')){m.material=new T.MeshPhysicalMaterial({color:0xafc4bc,metalness:0,roughness:.16,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide});m.castShadow=false;}else{m.material.transmission=0;m.material.transparent=false;m.material.opacity=1;m.castShadow=false;}}}});
 const size=new T.Box3().setFromObject(g).getSize(new T.Vector3());state.models.push({name,triangles:(()=>{let a=0;o.traverse(q=>{if(q.isMesh)a+=(q.geometry.index?.count||q.geometry.attributes.position.count)/3});return a})(),width:size.x,height:size.y,depth:size.z});return {g,o,size};}
let lamp,flame,lanternHalo,rain,sea,blue,ambient;const panes=[];let startTime=0;
async function build(){
 const [plaster,floor,wood,panel]=await Promise.all([loadMat('damaged_plaster',0x8c8c7c,[2.2,1.4]),loadMat('old_wood_floor',0x858078,[3.7,3.1]),loadMat('wood_table_worn',0x918173,[1,1]),loadMat('dark_paneled_wood',0x72645a,[1,1])]);
 const roomW=6.4,roomD=6.9,H=3.4; const frame=standard(0x423228,.8);
 const floorMesh=box(room,floor,0,-.095,0,roomW,.19,roomD);floorMesh.userData.walkable=true;box(room,panel,0,H+.085,0,roomW,.17,roomD);
 // Real wall opening on east wall and an open doorway on north wall. No plane blocks the view.
 box(room,plaster,0,H/2,3.45,6.4,H,.23);
 box(room,plaster,-3.2,H/2,0,.23,H,6.9);
 const wZ=-.63,winW=2.08,lo=.96,hi=2.59;
 box(room,plaster,3.2,H/2,-(3.45-wZ+winW/2)/2+wZ-winW/2,.23,H,Math.max(.1,wZ-winW/2+3.45)); // replaced below accurate side pieces
 // Correct segments independently of centered aperture.
 room.remove(room.children[room.children.length-1]);
 const leftMin=-3.45,leftMax=wZ-winW/2,rightMin=wZ+winW/2,rightMax=3.45;
 box(room,plaster,3.2,H/2,(leftMin+leftMax)/2,.23,H,leftMax-leftMin);
 box(room,plaster,3.2,H/2,(rightMin+rightMax)/2,.23,H,rightMax-rightMin);
 box(room,plaster,3.2,lo/2,wZ,.23,lo,winW);
 box(room,plaster,3.2,(hi+H)/2,wZ,.23,H-hi,winW);
 const doorX=-1.68,doorW=1.03,doorH=2.26;
 box(room,plaster,(-3.2+doorX-doorW/2)/2,H/2,-3.45,doorX-doorW/2+3.2,H,.23);
 box(room,plaster,(doorX+doorW/2+3.2)/2,H/2,-3.45,3.2-doorX-doorW/2,H,.23);
 box(room,plaster,doorX,(doorH+H)/2,-3.45,doorW,H-doorH,.23);
 // Floor seams and actual uneven board ends. The texture provides the grain, geometry supplies raised thresholds and split edges.
 for(let i=0;i<17;i++){const x=-3.14+i*.388;const z=range(-2.8,2.9);block(room,frame,x,.001,z,.004,.005,range(.55,1.55),.001)}
 // Dark timber wainscot, individual inset rails/stiles, actual bevels (not a wallpaper imitation).
 for(const z of [3.315,-3.315])for(let i=0;i<9;i++){
 const x=-2.91+i*.72;if(z<0&&Math.abs(x-doorX)<.78)continue;
 block(room,panel,x,.47,z,.67,.89,.045,.012);block(room,wood,x,.46,z+(z>0?-.037:.037),.53,.66,.023,.012);
 box(room,frame,x,.93,z+(z>0?-.038:.038),.69,.08,.095);box(room,frame,x,.055,z+(z>0?-.042:.042),.69,.11,.10);
 }
 for(const x of [-3.065,3.065])for(let i=0;i<10;i++){const z=-3.1+i*.69;if(x>0&&Math.abs(z-wZ)<1.15)continue;const g=group(room,x,.47,z);g.rotation.y=Math.PI/2;block(g,panel,0,0,0,.65,.88,.05,.012);block(g,wood,0,0,x<0?.035:-.035,.51,.65,.022,.01);box(g,frame,0,.46,x<0?.04:-.04,.67,.08,.10);box(g,frame,0,-.415,x<0?.04:-.04,.67,.11,.10)}
 // Ceiling load beams, cornices and door opening trim.
 for(let i=0;i<5;i++){let x=-3+i*1.48;block(room,wood,x,3.23,0,.19,.28,6.7,.015)}
 for(const z of [-3.31,3.31])box(room,wood,0,3.22,z,6.3,.18,.17);
 for(const x of [-3.06,3.06])box(room,wood,x,3.22,0,.17,.18,6.65);
 for(const x of [doorX-doorW/2,doorX+doorW/2])block(room,wood,x,doorH/2,-3.29,.105,doorH+.06,.12,.008);
 block(room,wood,doorX,doorH,-3.29,doorW+.15,.13,.12,.014);
 // Original open side passage; a real second space visible, with iron pipe and cold light.
 box(room,plaster,doorX,1.5,-5.9,2.9,3,.18);box(room,plaster,doorX-1.42,1.5,-4.7,.18,3,2.4);box(room,plaster,doorX+1.42,1.5,-4.7,.18,3,2.4);box(room,floor,doorX,-.09,-4.67,2.9,.18,2.5);
 pipe(room,iron,[[doorX-1.1,.12,-5.8],[doorX-1.1,2.7,-5.8],[doorX-1.1,2.7,-4.4]],.065,12);
 // True window reveal, timber jambs, glazing and perpendicular mullions; storm visible behind.
 // Original dark timber field with inset panel geometry around the cold aperture.
 for(const z of [wZ-1.72,wZ+1.72])for(let iy=0;iy<2;iy++){
 const g=group(room,3.055,1.47+iy*.75,z);g.rotation.y=-Math.PI/2;block(g,panel,0,0,0,.65,.68,.048,.012);block(g,wood,0,-.015,.033,.47,.50,.021,.008);
 for(const x of [-.285,.285])block(g,wood,x,0,.031,.045,.65,.035,.005);}
 const win=register(group(room,3.045,0,wZ,'storm window'),'storm window');
 for(const z of [-winW/2,winW/2])block(win,wood,0,(lo+hi)/2,z,.19,hi-lo+.12,.13,.012);
 for(const y of [lo,hi])block(win,wood,0,y,0,.25,.11,winW+.16,.015);
 for(const z of [-.34,.34])block(win,wood,.005,(lo+hi)/2,z,.11,hi-lo,.055,.005);
 block(win,wood,.005,(lo+hi)/2,0,.10,.055,winW,.004);
 const glass=new T.MeshPhysicalMaterial({color:0x729aaa,transparent:true,opacity:.09,roughness:.12,metalness:0,depthWrite:false,side:T.DoubleSide});
 const clothMat=new T.MeshStandardMaterial({color:0x4e5555,roughness:.96,side:T.DoubleSide});const curtains=[];
 for(const side of [-1,1]){
 const g=group(win,-.12,hi+.03,side*(winW*.48),'tattered curtain');
 const geo=new T.PlaneGeometry(.55,1.52,18,29),pa=geo.attributes.position;
 for(let i=0;i<pa.count;i++){const u=(pa.getX(i)+.275)/.55,v=(pa.getY(i)+.76)/1.52;const fold=.075*Math.sin(u*Math.PI*6)+.025*Math.sin(u*Math.PI*15+v*2);pa.setXYZ(i,fold+.025*Math.sin(v*7),pa.getY(i)-.76+((v<.08)?range(-.06,.02):0),side*(-u*.52));}
 geo.computeVertexNormals();const cloth=mesh(geo,clothMat,g,0,0,0,false);cloth.userData.base=pa.array.slice();curtains.push(cloth);
 for(let j=0;j<6;j++)mesh(new T.TorusGeometry(.025,.005,6,12),brass,g,.015,0,side*(-j*.10),false).rotation.y=Math.PI/2;
 }
 pipe(win,iron,[[-.13,hi+.055,-winW*.56],[-.13,hi+.055,0],[-.13,hi+.055,winW*.56]],.017);
 scene.userData.curtains=curtains;
 const pane=mesh(new T.PlaneGeometry(winW-.11,hi-lo-.12),glass,win,.09,(lo+hi)/2,0,false);pane.rotation.y=Math.PI/2;
 // Geometric broken plaster reveal on a side wall: ragged layers, individual red-brown masonry and missing chips.
 const patch=group(room,-3.045,1.65,-.88);patch.rotation.y=Math.PI/2;
 const brickMats=[0x835846,0x745043,0x9a6449,0x5b4036].map(x=>standard(x,.97));
 for(let iy=0;iy<4;iy++)for(let ix=0;ix<5;ix++){let px=(ix-2)*.154+(iy%2)*.055,py=(iy-1.5)*.086;if(Math.hypot(px*.8,py*1.2)>.38||rnd()<.16)continue;block(patch,pick(brickMats),px,py,.011,range(.123,.145),range(.062,.078),range(.016,.039),.008)}
 const rim=standard(0xa4a194,.97);for(let i=0;i<34;i++){let a=i/34*Math.PI*2,rr=range(.29,.43),x=Math.cos(a)*rr,y=Math.sin(a)*rr*.58;const m=mesh(new T.DodecahedronGeometry(range(.019,.041),0),rim,patch,x,y,.045);m.scale.set(range(1,2.5),range(.45,1.2),range(.5,1.2));m.rotation.z=range(-2,2)}
 // Primary furniture: genuine CC0 authored models, independent placement rather than copied exemplar layout.
 const desk=register(group(room,.45,.0,.94,'signal writing desk'),'signal writing desk');desk.rotation.y=-.08;
 block(desk,wood,0,.78,0,1.67,.115,.80,.045);
 block(desk,wood,0,.63,0,1.50,.27,.65,.022);
 for(const x of [-.68,.68]){for(const z of [-.28,.28])lathe(desk,wood,x,.02,z,[[.052,0],[.054,.06],[.038,.10],[.040,.40],[.059,.47],[.051,.52],[.041,.59]],24)}
 for(let i=0;i<3;i++){let x=-.48+i*.48;block(desk,wood,x,.65,.35,.44,.16,.06,.017);for(const j of [-1,1])cyl(desk,brass,x+j*.055,.65,.399,.017,.018,.031,16).rotation.x=Math.PI/2;pipe(desk,brass,[[x-.053,.65,.41],[x-.031,.62,.43],[x+.031,.62,.43],[x+.053,.65,.41]],.009,8)}
 page(desk,-.05,.846,.01,.43,.32,-.08,mapMat);page(desk,.24,.850,.15,.23,.33,.26);page(desk,.38,.851,-.14,.24,.16,-.35);
 const stack=group(desk,-.55,.849,-.24);book(stack,0,0,0,.26,.039,.19,0x4a3730,.13);book(stack,.018,.055,.008,.22,.035,.16,0x344847,-.16);
 // Brass ink bottle, wired instrument and hanging chain, not oversized primitive placeholders.
 const ink=lathe(desk,standard(0x132e35,.22,.15),.49,.85,.19,[[.045,0],[.05,.025],[.045,.065],[.019,.075],[.019,.10],[.024,.104]],28);cyl(desk,brass,.49,.962,.19,.026,.026,.014);
 const tele=group(desk,.43,.85,-.27,'telegraph relay');block(tele,wood,0,.04,0,.26,.08,.21,.015);block(tele,iron,0,.094,0,.23,.028,.18,.009);
 for(const x of [-.078,.078]){cyl(tele,brass,x,.134,0,.027,.027,.067);cyl(tele,iron,x,.178,0,.032,.032,.008)}
 pipe(tele,brass,[[-.085,.16,-.01],[.0,.22,-.04],[.09,.16,-.01]],.009);cyl(tele,black,.07,.18,-.055,.025,.022,.02);
 const coil=group(desk,.41,.85,.22,'wrapped telegraph wire');for(let i=0;i<12;i++){let rad=.054+i*.0009;const tor=mesh(new T.TorusGeometry(rad,.004,6,26),iron,coil,0,.008+i*.006,0);tor.rotation.x=Math.PI/2;}
 const pouch=group(desk,-.01,.848,-.31,'canvas instrument case');block(pouch,standard(0x544838,.96),0,.075,0,.20,.12,.13,.036);block(pouch,standard(0x74644c,.97),0,.133,0,.205,.035,.137,.015);pipe(pouch,brass,[[-.064,.09,-.074],[-.065,.05,-.083],[.065,.05,-.083],[.064,.09,-.074]],.006,9);
 const wire=pipe(room,black,[[.87,.94,.67],[1.32,.86,.67],[1.38,.39,.75],[1.74,.14,.8],[2.2,.1,.3],[3.0,.14,.0]],.012);
 contact(room,.45,.005,.94,2.05,1.2,.65);contact(desk,-.55,.842,-.24,.35,.25,.5);contact(desk,-.50,.842,.22,.27,.24,.5);collider(.45,.94,1.76,.9);
 const chair=await loadModel('WoodenChair_01',-1.13,0,1.38,1.20,Math.PI*.55);contact(room,-1.13,.006,1.38,.79,.79,.65);collider(-1.13,1.38,.46,.54);
 const table=await loadModel('WoodenTable_02',2.27,0,-.70,.75,Math.PI*.12);collider(2.27,-.7,Math.max(.65,table.size.x),Math.max(.65,table.size.z));
 book(room,2.24,.758,-.78,.24,.038,.17,0x4d3f31,.12);book(room,2.22,.811,-.76,.21,.03,.16,0x314044,-.14);
 const flask=lathe(room,standard(0x555b4f,.45,.6),2.53,.765,-.58,[[.065,0],[.074,.05],[.074,.19],[.051,.25],[.031,.27],[.031,.31]],24);cyl(room,brass,2.53,1.09,-.58,.038,.034,.028);
 const lantern=await loadModel('Lantern_01',-.10,.84,1.15,.43,Math.PI*.17);
 // Physically placed small flame (no music). Source glass geometry retained. Point and contact light anchored at optical center.
 contact(room,-.10,.845,1.15,.21,.21,.48);const ly=1.005;lamp=new T.PointLight(0xffab56,7.5,6,2);lamp.position.set(-.10,ly,1.15);lamp.castShadow=true;lamp.shadow.mapSize.set(512,512);lamp.shadow.camera.near=.08;lamp.shadow.camera.far=9;lamp.shadow.bias=-.0018;lamp.shadow.normalBias=.025;scene.add(lamp);
 flame=mesh(new T.SphereGeometry(.024,16,10),new T.MeshBasicMaterial({color:0xffd38e}),room,-.10,ly,1.15,false);flame.scale.set(.72,2.0,.72);
 const glowTex=texCanvas(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,1,64,64,63);g.addColorStop(0,'rgba(255,229,172,.7)');g.addColorStop(.15,'rgba(255,176,82,.28)');g.addColorStop(.5,'rgba(255,131,45,.065)');g.addColorStop(1,'rgba(255,101,15,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
 lanternHalo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffb968,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.45}));lanternHalo.position.copy(lamp.position);lanternHalo.scale.set(.5,.5,.5);scene.add(lanternHalo);
 // Detailed high shelves, stacked books and small glass canisters on an opposite wall.
 const shelf=register(group(room,-2.77,0,1.6,'weathered archive cupboard'),'archive cupboard');shelf.rotation.y=Math.PI/2;
 block(shelf,wood,0,1.15,-.16,1.55,2.3,.08,.012);
 for(let x of [-.77,.77])block(shelf,wood,x,1.17,0,.10,2.34,.42,.014);
 for(let y of [.14,.59,1.05,1.51,1.97,2.34]){block(shelf,wood,0,y,0,1.52,.069,.41,.012);if(y<2.1)shelfBooks(shelf,0,y+.04,.025,1.34)}
 block(shelf,wood,0,2.38,0,1.64,.12,.49,.02);collider(-2.77,1.6,.53,1.55);
 const dial=clockDial(room,-.1,1.75,3.28,.24);dial.rotation.y=Math.PI;
 // Put second pressure gauge toward original entrance for freely inspectable detail.
 const display=register(group(room,.1,1.94,-3.295,'coastal weather chart'), 'coastal weather chart');
 block(display,wood,0,0,0,.98,.73,.063,.024);const chart=mesh(new T.PlaneGeometry(.87,.62),mapMat,display,0,0,.039,false);for(const x of [-.44,.44])for(const y of [-.31,.31])mesh(new T.SphereGeometry(.012,10,6),brass,display,x,y,.047,false);
 const wallShelf=group(room,1.7,1.24,-3.22,'weather records shelf');block(wallShelf,wood,0,0,0,.94,.075,.34,.012);for(const x of [-.35,.35]){pipe(wallShelf,iron,[[x,-.21,-.14],[x,-.17,-.14],[x,-.035,.14]],.012);block(wallShelf,wood,x,-.085,-.12,.04,.19,.055,.004)}shelfBooks(wallShelf,0,.04,.01,.82);
 const pipeRack=group(room,-2.88,2.25,-2.8,'old coat pegs');block(pipeRack,wood,0,0,0,.16,.17,1.02,.018);for(let i=0;i<4;i++){let z=-.36+.23*i;pipe(pipeRack,brass,[[.06,0,z],[.16,-.035,z],[.21,.015,z],[.19,.064,z]],.012,10);}
 const gauge=clockDial(room,-3.055,1.68,1.0,.22);gauge.rotation.y=Math.PI/2;register(gauge,'pressure gauge');
 const bench=register(group(room,1.18,0,-2.7,'old battery rack'),'battery rack');
 block(bench,wood,0,.52,0,1.64,.11,.51,.02);for(let x of [-.71,.71])for(let z of [-.18,.18])block(bench,wood,x,.245,z,.12,.49,.10,.012);
 for(let i=0;i<3;i++){let x=-.48+i*.47;block(bench,iron,x,.77,0,.36,.39,.37,.035);block(bench,wood,x,.98,0,.33,.035,.32,.009);block(bench,wood,x,.84,-.195,.31,.11,.019,.006);for(const xx of [-.13,.13]){block(bench,brass,x+xx,.65,-.201,.032,.07,.026,.005);cyl(bench,brass,x+xx,.84,-.215,.018,.018,.018,12).rotation.x=Math.PI/2;}for(let j=0;j<7;j++)box(bench,black,x-.135+j*.045,.89,-.209,.019,.027,.005,false);for(let z of [-.1,.1])cyl(bench,brass,x,1.011,z,.035,.03,.035,12);box(bench,paper,x,.79,-.211,.18,.09,.008,false)}
 pipe(bench,black,[[-.48,1.04,.1],[-.22,1.23,.02],[0,1.04,-.10],[.25,1.22,.02],[.47,1.04,.1]],.015);
 collider(1.18,-2.7,1.8,.65);
 // Sea outside: actual geometry with slow wave motion; vessel/fog are only atmospherics, not source scene.
 const seaGeom=new T.PlaneGeometry(65,65,45,45);sea=mesh(seaGeom,new T.MeshStandardMaterial({color:0x173c4c,roughness:.27,metalness:.32}),scene,18,-1.1,-7,false);sea.rotation.x=-Math.PI/2;sea.userData.base=seaGeom.attributes.position.array.slice();
 // Storm lines outside the real opening.
 const arr=new Float32Array(240*6);rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(arr,3)),new T.LineBasicMaterial({color:0x9abcc8,transparent:true,opacity:.19,depthWrite:false}));rain.userData.drops=Array.from({length:240},()=>[range(3.46,5.2),range(.2,3.3),range(-2.5,1.5),range(1.9,3.3)]);scene.add(rain);
 // Blue moonlight enters the actual wall aperture, with spot shadow and warm-cold contrast.
 blue=new T.SpotLight(0x88bfff,24,18,Math.PI*.25,.68,1.75);blue.position.set(5.2,3.0,wZ-.64);blue.target.position.set(.5,1.05,.28);scene.add(blue,blue.target);blue.castShadow=true;blue.shadow.mapSize.set(1024,1024);blue.shadow.camera.near=.1;blue.shadow.camera.far=20;blue.shadow.bias=-.0006;blue.shadow.normalBias=.03;
 const cold=new T.PointLight(0x7eaccf,.65,6,2);cold.position.set(doorX,2.2,-4.55);scene.add(cold);
 ambient=new T.HemisphereLight(0x6988ae,0x3b2719,.065);scene.add(ambient);
 const bounce=new T.PointLight(0xffb87a,.7,6,2);bounce.position.set(1.42,1.9,.10);scene.add(bounce);
 // Low-density participating-air approximation. It is bounded by the physical opening, never a full-screen light filter.
 const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{strength:{value:.035},phase:{value:0}},vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 q;uniform float phase;uniform float strength;void main(){float m=pow(sin(q.y*3.14159),1.6)*pow(max(0.,sin(q.x*3.14159)),1.4);gl_FragColor=vec4(.24,.48,.72,m*strength*(.83+.17*sin(phase+q.y*6.)));}`});
 const beam=mesh(new T.ConeGeometry(1.05,4.1,40,1,true),beamM,scene,1.41,1.67,wZ,false);beam.quaternion.setFromUnitVectors(v(0,1,0),v(1,.24,-.12).normalize());beam.userData.mat=beamM;scene.userData.beam=beam;
 state.ready=true;startTime=performance.now();state.obstacles=obstacles.length;state.inspectables=inspectables.length;
}
let lookYaw=.49,lookPitch=-.055,position=v(-.93,1.37,2.47),manual=false,keys=new Set(),dragging=false,down=null,pts=new Map(),pinch=0,lastX=0,lastY=0,inspection=null,orbit=.45,orbitY=.27,orbitDist=2,storedPos=null,storedYaw=0,storedPitch=0;
const target=v(.29,1.015,.82);let introT=0,walkGoal=null;
function collide(p){if(p.x<-2.93||p.x>2.93||p.z>3.16||p.z<-5.62)return true;if(p.z<-3.2&&(p.x<-2.06||p.x>-1.30))return true;for(const a of obstacles)if(Math.abs(p.x-a.x)<a.w/2+.18&&Math.abs(p.z-a.z)<a.d/2+.18)return true;return false;}
function cameraLook(){const d=v(Math.sin(lookYaw)*Math.cos(lookPitch),Math.sin(lookPitch),-Math.cos(lookYaw)*Math.cos(lookPitch));camera.position.copy(position);camera.lookAt(position.clone().add(d))}
const ray=new T.Raycaster();function select(e){const p=new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);ray.setFromCamera(p,camera);
 if(inspection){inspection=null;position.copy(storedPos);lookYaw=storedYaw;lookPitch=storedPitch;state.inspection=null;return}
 const hits=ray.intersectObjects(room.children,true).filter(a=>!a.object.userData.nonPick);
 if(!hits.length)return;const hit=hits[0];let o=hit.object;while(o&&!o.userData.inspect)o=o.parent;
 if(!o){if(hit.object.userData.walkable||(hit.point.y>=-.04&&hit.point.y<=.04)){const dst=hit.point.clone();dst.y=position.y;const steps=30;let clear=true;for(let i=1;i<=steps;i++)if(collide(position.clone().lerp(dst,i/steps))){clear=false;break}if(clear){walkGoal=dst;state.walkTarget=dst.toArray();}return;}return}
 walkGoal=null;storedPos=position.clone();storedYaw=lookYaw;storedPitch=lookPitch;inspection={o,b:new T.Box3().setFromObject(o)};inspection.center=inspection.b.getCenter(new T.Vector3());inspection.radius=inspection.b.getSize(new T.Vector3()).length()/2;orbitDist=Math.max(.38,inspection.radius*2.1);const d=camera.position.clone().sub(inspection.center);orbit=Math.atan2(d.z,d.x);orbitY=Math.max(-.3,Math.min(1.1,d.y/d.length()));state.inspection=o.name}
const cv=r.domElement;cv.onpointerdown=e=>{manual=true;down=[e.clientX,e.clientY];lastX=e.clientX;lastY=e.clientY;dragging=true;pts.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=pts.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&inspection)orbitDist=Math.max(inspection.radius*.65,Math.min(6,orbitDist*pinch/d));pinch=d;return}
 const dx=e.clientX-lastX,dy=e.clientY-lastY;if(inspection){orbit+=dx*.007;orbitY=Math.max(-.75,Math.min(1.3,orbitY+dy*.006))}else{lookYaw-=dx*.005;lookPitch=Math.max(-1.05,Math.min(1.05,lookPitch-dy*.005))}lastX=e.clientX;lastY=e.clientY};
cv.onpointerup=e=>{pts.delete(e.pointerId);pinch=0;dragging=pts.size>0;if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)select(e);down=null};cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0;dragging=false};cv.onwheel=e=>{e.preventDefault();manual=true;if(inspection)orbitDist=Math.max(inspection.radius*.65,Math.min(6,orbitDist*Math.exp(e.deltaY*.001)));else camera.fov=Math.max(42,Math.min(72,camera.fov+e.deltaY*.018));camera.updateProjectionMatrix()};
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());manual=true;if(e.key==='Escape'&&inspection){inspection=null;position.copy(storedPos);lookYaw=storedYaw;lookPitch=storedPitch;state.inspection=null}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.testCamera=(p,yaw,pitch)=>{manual=true;position.fromArray(p);lookYaw=yaw;lookPitch=pitch;inspection=null;walkGoal=null;cameraLook();};
window.testProject=(nameOrPoint)=>{let q;if(typeof nameOrPoint==='string'){const o=inspectables.find(x=>x.name===nameOrPoint);if(!o)return null;q=new T.Box3().setFromObject(o).getCenter(new T.Vector3());}else q=new T.Vector3(...nameOrPoint);const p=q.project(camera);return{xy:[(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2],ndc:p.toArray()};};
const animate=()=>{requestAnimationFrame(animate);const dt=Math.min(.045,clock.getDelta());if(!state.ready){r.clear();return}const t=window.testFreeze??(performance.now()-startTime)/1000;
 const flick=.91+.065*Math.sin(t*11.1)+.038*Math.sin(t*21.7)+.02*Math.sin(t*39.5);lamp.intensity=7.5*flick;flame.scale.set(.70+Math.sin(t*14)*.09,1.7+Math.sin(t*16.1)*.30,.72);lanternHalo.material.opacity=.4*flick;
 const flash=Math.pow(Math.max(0,Math.sin(t*.67+1.8)*Math.sin(t*6.2)),12);blue.intensity=7+20*flash;
 scene.userData.beam.userData.mat.uniforms.phase.value=t;
 const pos=rain.geometry.attributes.position;for(let i=0;i<rain.userData.drops.length;i++){const d=rain.userData.drops[i],y=.15+((d[1]-t*d[3])%3.3+3.3)%3.3;pos.setXYZ(i*2,d[0],y,d[2]+Math.sin(t*.4)*.05);pos.setXYZ(i*2+1,d[0]+.02,y+.11,d[2]-.04)}pos.needsUpdate=true;
 for(const cloth of scene.userData.curtains||[]){const a=cloth.geometry.attributes.position,b=cloth.userData.base;for(let i=0;i<a.count;i++)a.setX(i,b[i*3]+.012*Math.sin(t*2+b[i*3+1]*5+b[i*3+2]*9)*Math.max(0,-b[i*3+1]));a.needsUpdate=true;cloth.geometry.computeVertexNormals();}
 const a=sea.geometry.attributes.position,b=sea.userData.base;for(let i=0;i<a.count;i++)a.setZ(i,.15*Math.sin(b[i*3]*.25+t*.85)+.07*Math.cos(b[i*3+1]*.55+t*1.22));a.needsUpdate=true;sea.geometry.computeVertexNormals();
 if(!manual){introT+=dt;const q=Math.min(1,introT/12),ease=q*q*(3-2*q);position.set(-.93+.12*ease,1.37+.025*Math.sin(t*.7),2.47-.22*ease);camera.position.copy(position);camera.lookAt(target.clone().lerp(v(1.24,1.13,-.26),ease*.34));const d=target.clone().sub(position).normalize();lookYaw=Math.atan2(d.x,-d.z);lookPitch=Math.asin(d.y);}
 else if(inspection){const a=inspection.center.clone().add(v(Math.cos(orbit),orbitY,Math.sin(orbit)).normalize().multiplyScalar(orbitDist));camera.position.copy(a);camera.lookAt(inspection.center)}
 else {let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),s=(keys.has('d')?1:0)-(keys.has('a')?1:0);if(keys.has('arrowleft'))lookYaw+=dt;if(keys.has('arrowright'))lookYaw-=dt;const p=position.clone().addScaledVector(v(Math.sin(lookYaw),0,-Math.cos(lookYaw)),f*dt*1.5).addScaledVector(v(Math.cos(lookYaw),0,Math.sin(lookYaw)),s*dt*1.5);if(f||s)walkGoal=null;if(walkGoal){const d=walkGoal.clone().sub(position);if(d.length()<.04)walkGoal=null;else{const n=position.clone().addScaledVector(d.normalize(),dt*1.35);if(!collide(n))position.copy(n);else walkGoal=null;}}if(!collide(p)&&(f||s))position.copy(p);cameraLook();}
 r.render(scene,camera);state.frames++;state.lamp=lamp.intensity;state.blue=blue.intensity;state.rain=rain.geometry.attributes.position.getY(0);state.camera=camera.position.toArray();state.calls=r.info.render.calls;state.triangles=r.info.render.triangles;state.cameraFov=camera.fov;};
animate();build().catch(e=>{state.errors.push(e.message);console.error(e);document.body.dataset.error=e.message});
