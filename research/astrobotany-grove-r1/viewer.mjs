import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {build,distances,rockTop} from './host.mjs';
import {height} from './fixture.mjs';
import {section,sweep} from './blood-sweep.mjs';
import {Rng} from './src/core/rng.js';
(async()=>{
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,60),world=new T.Group();scene.add(world);scene.background=new T.Color(0x101b20);scene.fog=new T.FogExp2(0x101b20,.045);
const pem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pem.fromScene(room,.07).texture;room.dispose();pem.dispose();
scene.add(new T.HemisphereLight(0xa4d4d5,0x31213e,2));const sun=new T.DirectionalLight(0xffd4a0,3.7);sun.position.set(-4,7,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:18});sun.shadow.normalBias=.02;sun.shadow.bias=-.0001;scene.add(sun);
const rim=new T.DirectionalLight(0x7ceaff,2.4);rim.position.set(3,4,-5);scene.add(rim);
const V=(x,y,z)=>new T.Vector3(x,y,z),shared={
 stem:new T.MeshStandardMaterial({color:0x284b4d,roughness:.63,metalness:.18,emissive:0x082629,emissiveIntensity:.25}),
 petal:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.5,metalness:.15,emissive:0x0c3033,emissiveIntensity:.28}),
 vein:new T.MeshStandardMaterial({color:0xd5ffbb,emissive:0x58e9ad,emissiveIntensity:.9,roughness:.36}),
 orb:new T.MeshStandardMaterial({color:0xe2ffcb,emissive:0x68ffd6,emissiveIntensity:2.2,roughness:.2,metalness:.12}),
 rock:new T.MeshStandardMaterial({color:0x26363c,roughness:.93,metalness:.05})
};
function geometry(data){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions.flat(),3));g.setAttribute('normal',new T.Float32BufferAttribute(data.normals.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uvs.flat(),2));g.setIndex(data.indices);g.computeBoundingSphere();return g}
function mesh(g,mat,parent){let m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
function tube(parent,knots,width,sides=9,mat=shared.stem){let data=sweep(knots.map((p,i)=>section(p,width[i],width[i]*.8)),[1,.05,0],sides,3);return mesh(geometry(data),mat,parent)}
function leafGeometry(angle,L,W,up,phase,colorA,colorB){let p=[],ix=[],c=[],rows=18,cols=8,dir=[Math.cos(angle),Math.sin(angle)],side=[-dir[1],dir[0]];
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){let t=i/rows,u=2*j/cols-1,rad=L*t,w=W*Math.pow(Math.sin(Math.PI*t),.73)*(1+.1*Math.sin(t*13+phase)),edge=.075*u*u*Math.sin(t*4.8+phase),ridge=.035*Math.sin(t*24+phase)*(1-u*u),y=up*Math.sin(t*Math.PI*.8)-.35*L*t*t+edge+ridge;p.push(dir[0]*rad+side[0]*u*w,y,dir[1]*rad+side[1]*u*w);
 let z=.3+.6*Math.sin(t*Math.PI)+.14*Math.cos(t*20+phase),h=Math.min(1,Math.max(0,Math.abs(u)*.7+z*.2));let col=colorA.clone().lerp(colorB,h);if(Math.abs(u)<.06)col.multiplyScalar(1.25);c.push(col.r,col.g,col.b);
 if(i<rows&&j<cols){let a=i*(cols+1)+j,b=a+cols+1;ix.push(a,b,a+1,a+1,b,b+1)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
let model,rootObjects=[],tops=[],lights=[],seed=17,lod=0,clock=0,pulseTime=-100,source=0,paused=false,frames=0,last=performance.now(),dirty=true,angle=1.02,elev=.54,dist=6.75,target=V(0,.86,.24),drag=new Map(),pinch=0;
const rootUniform={uPulseTime:{value:-100}};
function rootMaterial(){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.11,side:T.DoubleSide,emissive:0x0b2927,emissiveIntensity:.22});m.onBeforeCompile=s=>{s.uniforms.uPulseTime=rootUniform.uPulseTime;s.vertexShader='attribute float arrival; varying float vArrival;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvArrival=arrival;');s.fragmentShader='varying float vArrival; uniform float uPulseTime;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat pulse=exp(-pow((uPulseTime-vArrival)*5.5,2.0))*step(0.0,uPulseTime)*step(vArrival,100.0);totalEmissiveRadiance+=vec3(0.025,1.25,1.4)*pulse;')};return m}
let rootsMat=rootMaterial();
function clear(){for(let o of [...world.children]){o.traverse(x=>{if(x.isMesh)x.geometry.dispose();if(x.isSprite)x.material.dispose()});world.remove(o)}rootObjects=[];tops=[];lights=[]}
function ground(){let g=new T.PlaneGeometry(14,14,90,90);g.rotateX(-Math.PI/2);let p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);p.setY(i,height(x,z));let q=.64+.18*Math.sin(x*3.1+z*1.5)+.18*Math.cos(z*5.3-x*.8);c.push(.032*q,.065*q,.062*q)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0}),world)}
function plant(f,k){let p=f.plants[k],r=new Rng('meta-alien-bloom:'+f.seed+'/'+k),base=new T.Group();base.position.set(p.x,height(p.x,p.z),p.z);world.add(base);
 let H=p.genome.height,twist=r.range(-.3,.3),xb=r.range(-.15,.15),zb=r.range(-.13,.13);
 tube(base,[[0,0,0],[.035,H*.26,-.025],[xb*.45,H*.55,zb*.3],[xb,H*.83,zb],[xb*.9,H,zb*.8]],[.10,.092,.071,.05,.047],12,shared.stem);
 for(let i=0;i<7;i++){let a=i*Math.PI*2/7+twist,alt=H*(.32+.075*i),end=[Math.cos(a)*.48,alt+.20,Math.sin(a)*.48];tube(base,[[xb*.25,alt,zb*.25],[Math.cos(a)*.19,alt+.12,Math.sin(a)*.19],end],[.036,.024,.009],6,shared.stem);let l=mesh(leafGeometry(a,.44,.09,.13,r.range(0,6),new T.Color(0x184641),new T.Color(0x74c77a)),shared.petal,base);l.position.set(...end)}
 let head=new T.Group();head.position.set(xb,H,zb);base.add(head);
 const hue=k===2?0x8f6ea8:0x19726b,edge=k===2?0xe9b5c3:0xbde5a0;
 for(let i=0;i<9;i++){let a=i*Math.PI*2/9+twist,L=r.range(.72,.97)*(k===2?.79:1),W=r.range(.13,.21),up=r.range(.18,.38),ph=r.range(0,6);mesh(leafGeometry(a,L,W,up,ph,new T.Color(hue),new T.Color(edge)),shared.petal,head);
 let knots=[[0,.015,0],[Math.cos(a)*L*.33,up*.65,Math.sin(a)*L*.33],[Math.cos(a)*L*.67,up*.8-.10,Math.sin(a)*L*.67],[Math.cos(a)*L*.92,up*.45-.21,Math.sin(a)*L*.92]];
 tube(head,knots,[.014,.011,.007,.0028],5,shared.vein)}
 for(let i=0;i<5;i++){let a=i*Math.PI*2/5+twist+.3;mesh(leafGeometry(a,r.range(.32,.45),.09,.33,r.range(0,6),new T.Color(0x254e67),new T.Color(k===2?0xe6a9cc:0xc7ecb5)),shared.petal,head)}
 let lamp=mesh(new T.IcosahedronGeometry(.12,2),shared.orb,head);lamp.position.y=.13;let light=new T.PointLight(k===2?0xff87d4:0x74ffd8,.75,2.4,2);light.position.y=.17;head.add(light);tops.push({head,lamp,light,phase:r.range(0,6)});
}
function setSource(i){source=i%model.plants.length;pulseTime=clock;let d=distances(model.visual,source);for(let {g,m} of rootObjects){let a=g.attributes.arrival;for(let j=0;j<a.count;j++){let v=d[m.node[j]]/model.network.speed;a.setX(j,Number.isFinite(v)?v:1000)}a.needsUpdate=true}window.__arrivals=model.visual.heart.map(i=>d[i]/model.network.speed);document.querySelector('#status').textContent='Сигнал: растение '+(source+1);}
function regenerate(){document.querySelector('#status').textContent='Генерация…';clear();model=build(seed,lod);ground();
 for(let r of model.rocks){let o=mesh(new T.SphereGeometry(1,24,16),shared.rock,world);o.position.set(r.x,r.y,r.z);o.scale.set(r.r,r.h,r.r)}
 for(let m of model.meshes){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.position,3));g.setAttribute('normal',new T.BufferAttribute(m.normal,3));let colors=new Float32Array(m.position.length);for(let i=0;i<m.position.length/3;i++){let shade=m.colour[i*4+3]/255;for(let c=0;c<3;c++)colors[i*3+c]=(m.colour[i*4+c]/255)**2*(.58+.42*shade)}g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('uv',new T.BufferAttribute(m.uv,2));g.setAttribute('arrival',new T.BufferAttribute(new Float32Array(m.node.length).fill(1000),1));g.setIndex(new T.BufferAttribute(m.index,1));g.computeBoundingSphere();mesh(g,rootsMat,world);rootObjects.push({g,m})}
 model.plants.forEach((_,k)=>plant(model,k));setSource(source);document.querySelector('#status').textContent='Seed '+seed+' · '+model.meshes.reduce((s,m)=>s+m.triangles,0).toLocaleString()+' Δ';document.querySelectorAll('[data-lod]').forEach(b=>b.classList.toggle('active',+b.dataset.lod===lod));dirty=true;
}
function cam(){camera.position.set(target.x+dist*Math.cos(elev)*Math.sin(angle),target.y+dist*Math.sin(elev),target.z+dist*Math.cos(elev)*Math.cos(angle));camera.lookAt(target);dirty=true}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?Math.max(46,Math.min(68,34/camera.aspect)):42;camera.updateProjectionMatrix();cam()}window.addEventListener('resize',resize);resize();
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){let [a,b]=drag.values();pinch=Math.hypot(a.x-b.x,a.y-b.y)}});canvas.addEventListener('pointermove',e=>{let p=drag.get(e.pointerId);if(!p)return;if(drag.size===1){angle-=(e.clientX-p.x)*.007;elev=T.MathUtils.clamp(elev+(e.clientY-p.y)*.006,.10,1.40)}drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){let [a,b]=drag.values(),d=Math.hypot(a.x-b.x,a.y-b.y);dist=T.MathUtils.clamp(dist*pinch/Math.max(d,1),2.2,12);pinch=d}cam()});for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>drag.delete(e.pointerId));canvas.addEventListener('wheel',e=>{e.preventDefault();dist=T.MathUtils.clamp(dist*Math.exp(e.deltaY*.001),2.2,12);cam()},{passive:false});
document.querySelector('#seed').onclick=()=>{seed=seed===17?27:seed===27?83:17;regenerate()};document.querySelector('#pulse').onclick=()=>{setSource(source+1);dirty=true};document.querySelector('#reset').onclick=()=>{angle=1.02;elev=.54;dist=6.75;cam()};document.querySelector('#pause').onclick=e=>{paused=!paused;e.currentTarget.textContent=paused?'▶':'Ⅱ';dirty=true};document.querySelectorAll('[data-lod]').forEach(b=>b.onclick=()=>{lod=+b.dataset.lod;regenerate()});
function stage(t){rootUniform.uPulseTime.value=t;for(let i=0;i<tops.length;i++){let o=tops[i],a=window.__arrivals?.[i]??1000,p=Math.exp(-Math.pow((t-a)*4,2));o.head.rotation.x=.022*Math.sin(clock*1.12+o.phase);o.head.rotation.z=.031*Math.cos(clock*.85+o.phase);o.lamp.scale.setScalar(1+.13*p);o.light.intensity=.6+2.5*p}}
regenerate();window.__astro={gl:()=>renderer.getContext().getError(),sample:(seed0,lod0,pulse)=>{paused=true;if(seed!==seed0||lod!==lod0){seed=seed0;lod=lod0;regenerate()}clock=pulseTime+pulse;stage(pulse);renderer.render(scene,camera);dirty=false;return window.__astro.snapshot()},snapshot:()=>({seed,lod,frames,triangles:model.meshes.reduce((s,m)=>s+m.triangles,0),blood:model.selected,links:model.network.links.length,contact:model.contact.after.count,arrivals:window.__arrivals,angle,elev,dist,clock,gl:renderer.getContext().getError()}),pulse:i=>setSource(i)};
function frame(now){requestAnimationFrame(frame);if(paused&&!dirty)return;if(!paused&&now-last<30)return;let dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)clock+=dt;stage(clock-pulseTime);renderer.render(scene,camera);dirty=false;window.__frames=++frames}
document.querySelector('#controls').style.display='flex';window.__multiReady=true;requestAnimationFrame(frame);
})().catch(e=>{window.__multiFailure=String(e.stack||e);document.querySelector('#error').textContent=String(e.message||e);document.querySelector('#error').style.display='grid'});
