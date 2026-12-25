/* Original reusable canopy visualization: exact float32 geometry, batched foliage, adaptive tube rings, analytic local haze. */
const T=THREE, canvas=document.querySelector('canvas'), scene=new T.Scene(), cam=new T.PerspectiveCamera(60,1,.07,90);
let renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(1.25,devicePixelRatio||1));
renderer.outputColorSpace=T.SRGBColorSpace;
const GR=[], group=new T.Group();scene.add(group);let phase=0,playing=true,inspect=null,frame=0,now=performance.now(),last=now,errors=[];
const haze=`
vec3 fogLight(vec3 d){
 float h=clamp(d.y*.86+.44,0.,1.);
 float l=exp(-pow((d.x+.27)/.28,2.)-pow((d.y-.14)/.37,2.));
 float r=exp(-pow((d.x-.24)/.31,2.)-pow((d.y-.14)/.34,2.));
 float b=exp(-pow((d.x-.02)/.62,2.)-pow((d.y+.09)/.52,2.));
 return mix(vec3(.025,.011,.072),vec3(.13,.045,.38),b)+l*vec3(.70,.44,1.)+r*vec3(.85,.76,1.)+h*.025;
}
vec3 hazeColor(vec3 ro,vec3 p,vec3 intrinsic){
 vec3 delta=p-ro; float d=length(delta);vec3 dir=normalize(delta);
 float wall=1.-exp(-d*.043);float layer=pow(wall,1.27);
 vec3 sc=fogLight(dir)*layer;
 return intrinsic*exp(-d*.046)+sc;
}
`;
const vsrc=`varying vec3 vp;varying vec3 vn;uniform float uTime;attribute float flex;void main(){
 vec3 q=position; q.x+=flex*.035*sin(uTime*.76+position.z*.75+position.x*1.1); q.z+=flex*.025*cos(uTime*.62+position.z*.8);
 vec4 wp=modelMatrix*vec4(q,1.);vp=wp.xyz; vn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const fsrc=`varying vec3 vp;varying vec3 vn;uniform vec3 base;uniform float inspected;uniform float grain;
${haze}
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,39.425)))*43758.5453);}
void main(){
 vec3 n=normalize(vn);vec3 L=normalize(vec3(-.18,.54,-1.));vec3 R=normalize(vec3(.53,.35,-1.));float rim=pow(max(0.,1.-abs(dot(n,normalize(cameraPosition-vp)))),3.);
 float b=sin(vp.x*32.+vp.z*9.+sin(vp.y*7.))*sin(vp.z*18.+vp.y*9.); b=mix(b,b*.5+sin(vp.y*51.+sin(vp.x*9.+vp.z*16.)),.4);
 float g=mix(1.,.80+.20*b,grain);
 float diff=max(0.,dot(n,L))*.24+max(0.,dot(n,R))*.26;
 vec3 obj=base*(g*(.19+diff+inspected*.89))+rim*vec3(.075,.04,.17)*(diff+.11);
 if(inspected>.5){obj+=base*.18*pow(max(0.,dot(n,normalize(cameraPosition-vp))),.5);}
 vec3 c=inspected>.5?obj:hazeColor(cameraPosition,vp,obj);
 c=pow(clamp(c,0.,1.),vec3(.83));
 gl_FragColor=vec4(c,1.);
}`;
function mat(kind){return new T.ShaderMaterial({vertexShader:vsrc,fragmentShader:fsrc,uniforms:{uTime:{value:0},base:{value:new T.Vector3(...(kind==='ground'?[.062,.041,.083]:kind==='wood'?[.048,.027,.057]:[.026,.014,.041]))},grain:{value:kind==='wood'?1:0},inspected:{value:0}},side:T.DoubleSide});}
const mats={wood:mat('wood'),vine:mat('vine'),ground:mat('ground')};
let dome=new T.Mesh(new T.SphereGeometry(75,24,14),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec3 w;${haze}void main(){vec3 d=normalize(w-cameraPosition);vec3 c=fogLight(d);gl_FragColor=vec4(pow(clamp(c,.0,1.),vec3(.83)),1.);}`}));dome.renderOrder=-5;scene.add(dome)
function decode(entry){let b=fflate.gunzipSync(Uint8Array.from(atob(entry.b),c=>c.charCodeAt(0))),d=new Uint32Array(b.buffer,b.byteOffset,entry.v*3),id=new Int16Array(b.buffer,b.byteOffset+entry.v*12,entry.t*3),bits=new Uint32Array(entry.v*3),f=new Float32Array(bits.buffer),p=new Float32Array(bits.length),ind=new Uint32Array(id.length);for(let a=0;a<3;a++){let v=0;for(let i=0;i<entry.v;i++){v=(v^d[a*entry.v+i])>>>0;bits[i*3+a]=v;}}let q=0;for(let i=0;i<id.length;i++){q+=id[i];ind[i]=q;}for(let j=0;j<f.length;j+=3){p[j]=f[j];p[j+1]=f[j+2];p[j+2]=-f[j+1]}return {p,ind};}
function geometry(p,ind,kind){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ind,1));g.computeVertexNormals();let flex=new Float32Array(p.length/3);if(kind==='vine')for(let i=0;i<flex.length;i++)flex[i]=Math.pow(Math.floor((i%40)/4)/9,2);g.setAttribute('flex',new T.BufferAttribute(flex,1));g.computeBoundingSphere();return g;}
function lowVineIndices(n){let a=new Uint32Array(n/40*44*3),j=0;for(let b=0;b<n;b+=40){let rings=[0,2,4,6,8,9];for(let m=0;m<rings.length-1;m++)for(let k=0;k<4;k++){let s=b+rings[m]*4+k,t=b+rings[m]*4+(k+1)%4,u=b+rings[m+1]*4+(k+1)%4,v=b+rings[m+1]*4+k;a.set([s,t,u,s,u,v],j);j+=6;}a.set([b,b+2,b+1,b,b+3,b+2,b+36,b+37,b+38,b+36,b+38,b+39],j);j+=12;}if(j!==a.length)throw Error('LOD index count mismatch');return a}
function init(entries){for(const e of entries){const d=decode(e);const high=geometry(d.p,d.ind,e.kind),low=e.kind==='vine'?geometry(d.p,lowVineIndices(d.p.length/3),e.kind):high;
 let m=new T.Mesh(low,mats[e.kind]);m.name=e.name; m.userData={high,low,kind:e.kind,tree:e.name.match(/(\d+)$/)?.[1]??'floor'};group.add(m);GR.push(m);}
}
init(DATA);
function setLOD(){for(const m of GR){if(m.userData.kind==='vine'){let near=cam.position.distanceTo(m.geometry.boundingSphere.center)<7.5;m.geometry=inspect||near?m.userData.high:m.userData.low;}}}
function route(t){const k=(Math.sin(t*.105-Math.PI/2)+1)*.5;cam.position.set(.22*Math.sin(t*.21),1.75+.13*Math.sin(t*.11),8.5-7.4*k);cam.lookAt(.18*Math.sin(t*.16),6.65,-13-4*k)}
function orbit(){const d=inspect;cam.position.copy(d.center).add(new T.Vector3(Math.sin(d.az)*Math.cos(d.el),Math.sin(d.el),Math.cos(d.az)*Math.cos(d.el)).multiplyScalar(d.r));cam.lookAt(d.center);dome.position.copy(cam.position);}
function draw(t){phase=t;if(!inspect)route(t);else orbit();dome.position.copy(cam.position);for(let m of Object.values(mats)){m.uniforms.uTime.value=t;m.uniforms.inspected.value=inspect?1:0;}setLOD();renderer.render(scene,cam);frame++}
function resize(){let w=innerWidth||390,h=innerHeight||730;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?83:60;cam.updateProjectionMatrix();draw(phase)}addEventListener('resize',resize);
function tick(t){const dt=Math.min(.08,(t-last)/1000);last=t;if(playing&&!inspect)phase+=dt;draw(phase);requestAnimationFrame(tick)}
const ray=new T.Raycaster(),mouse=new T.Vector2();function select(x,y){if(inspect){let t=inspect.phase; for(let m of GR)m.visible=true;inspect=null;draw(t);return true;}mouse.set(2*x/innerWidth-1,1-2*y/innerHeight);ray.setFromCamera(mouse,cam);const hit=ray.intersectObjects(GR.filter(m=>m.userData.kind!=='ground'),false)[0];if(!hit)return false;let tree=hit.object.userData.tree, members=GR.filter(m=>m.userData.tree===tree);const center=hit.point.clone();center.y=Math.max(.9,center.y);let radius=2.9;inspect={phase,center,r:radius,az:.4,el:.3,tree};for(let m of GR)m.visible=members.includes(m);draw(phase);return true}
let touches=new Map(),start,dist=0,drag=false;function distance(){let [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===1){start={x:e.clientX,y:e.clientY};drag=false;}else{dist=distance();drag=true;}});
canvas.addEventListener('pointermove',e=>{let p=touches.get(e.pointerId);if(!p)return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(inspect&&touches.size===2){let d=distance();if(dist>0)inspect.r=T.MathUtils.clamp(inspect.r*dist/d,.55,18);dist=d;drag=true;}else if(inspect&&touches.size===1){if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)drag=true;if(drag){inspect.az-=(e.clientX-p.x)*.011;inspect.el=T.MathUtils.clamp(inspect.el+(e.clientY-p.y)*.009,-1.48,1.48)}}});
canvas.addEventListener('pointerup',e=>{touches.delete(e.pointerId);if(!drag&&touches.size===0)select(e.clientX,e.clientY)});canvas.addEventListener('pointercancel',e=>touches.delete(e.pointerId));canvas.addEventListener('wheel',e=>{if(inspect){e.preventDefault();inspect.r=T.MathUtils.clamp(inspect.r*Math.exp(e.deltaY*.002),.55,18)}},{passive:false});
window.__canopy={seek:t=>{playing=false;draw(t)},resume:()=>playing=true,state:()=>({phase,inspect:inspect?{tree:inspect.tree,az:inspect.az,el:inspect.el,r:inspect.r}:null,frames:frame,groups:GR.length,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,high:GR.filter(m=>m.userData.kind==='vine'&&m.geometry===m.userData.high&&m.visible).length}),rayPoints:()=>GR.filter(m=>m.userData.kind==='wood').map(m=>{let p=m.geometry.boundingSphere.center.clone().project(cam);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,id:m.name,z:p.z}}),view:(az,el,r)=>{if(!inspect)throw Error('no inspect');Object.assign(inspect,{az,el,r});draw(phase)}};
resize();requestAnimationFrame(tick);
