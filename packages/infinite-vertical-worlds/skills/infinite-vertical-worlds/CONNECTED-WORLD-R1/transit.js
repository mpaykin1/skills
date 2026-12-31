/* Original reusable META transit source. No imported assets; use owner's source materials via factory. */
(function(g){
'use strict';
const AX=['x','y','z'], U64=(1n<<64n)-1n;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const imod=(x,m)=>((x%m)+m)%m;
const tile=(x=0n,y=0n,z=0n)=>Object.freeze({x:BigInt(x),y:BigInt(y),z:BigInt(z)});
const key=t=>AX.map(a=>t[a].toString()).join(',');
const equal=(a,b)=>AX.every(k=>a[k]===b[k]);
function offset(t,axis,sign){if(!AX.includes(axis)||![1,-1].includes(sign))throw Error('invalid neighbor');return tile(...AX.map(k=>t[k]+(k===axis?BigInt(sign):0n)));}
function hash(s){let h=14695981039346656037n;for(const ch of s){h^=BigInt(ch.charCodeAt(0));h=(h*1099511628211n)&U64;}return h;}
function edge(t,axis,sign=1,seed='META-tower-R1'){
 const o=offset(t,axis,sign),a=sign===1?t:o,b=sign===1?o:t,id=key(a)+'/'+axis+'/'+seed,h=hash(id), vertical=axis==='y';
 const type=vertical?['stairs','escalator','lift'][Number(h%3n)]:['bridge','vault','gallery'][Number(h%3n)];
 const steps=16+Number((h>>8n)%13n), tread=.34,riser=.18, landing=1.8;
 const rise=vertical?steps*riser:0, run=type==='lift'?2.4:vertical?steps*tread:8+Number((h>>16n)%9n);
 const width=2.8+Number((h>>20n)%5n)*.25;
 return Object.freeze({id,a,b,axis,type,steps,tread,riser,rise,run,landing,length:run+2*landing,width,seed,style:Number((h>>30n)%4n),from:t,to:o,sign});
}
const neighbors=(t,seed)=>AX.flatMap(a=>[edge(t,a,1,seed),edge(t,a,-1,seed)]);
const sceneType=(t,seed='META-tower-R1')=>Number(hash(key(t)+'/scene/'+seed)%4n);
function localPosition(t,origin,scale=[32,16,32],span=8n){return AX.map((a,i)=>{const delta=t[a]-origin[a];if(delta>span||delta< -span)throw Error('rebase required');return Number(delta)*scale[i];});}
class BoundedCache{
 constructor(limit=27,dispose=()=>{}){if(!Number.isInteger(limit)||limit<1)throw Error('invalid limit');this.limit=limit;this.dispose=dispose;this.map=new Map();}
 get(k){if(!this.map.has(k))return undefined;const v=this.map.get(k);this.map.delete(k);this.map.set(k,v);return v;}
 set(k,v){if(this.map.has(k)){const old=this.map.get(k);this.map.delete(k);if(old!==v)this.dispose(old,k);}this.map.set(k,v);while(this.map.size>this.limit){const [j,w]=this.map.entries().next().value;this.map.delete(j);this.dispose(w,j);}return v;}
 update(t,build,seed){const list=[t,...neighbors(t,seed).map(e=>e.to)];for(const u of list){const k=key(u);if(this.get(k)===undefined)this.set(k,build(u));}return list;}
 clear(){for(const [k,v] of this.map)this.dispose(v,k);this.map.clear();}
}
const elevatorKeys=e=>({a:e.landing,b:e.landing+e.run});
function stairSupport(e,z,time=0){const q=z-e.landing;if(q<=0)return 0;if(q>=e.run)return e.rise;if(e.type==='stairs')return clamp(Math.floor(q/e.tread+1e-9),0,e.steps-1)*e.riser;if(e.type==='escalator'){const phase=imod(time*.55,e.tread);const lo=Math.floor((q-phase)/e.tread)*e.tread+phase;return clamp(lo,0,e.run)*e.riser/e.tread;}return 0;}
function supports(e,s){return e.type==='lift'?(s.z<=e.landing?0:s.z>=e.landing+e.run?e.rise:s.platformY):stairSupport(e,s.z,s.time);}
function createController(e,{from=e.from,playerRadius=.28,stepHeight=.24,initialLiftY=0}={}){
 if(!equal(from,e.a)&&!equal(from,e.b))throw Error('from must be edge endpoint');
 if(!Number.isFinite(playerRadius)||playerRadius<=0||playerRadius*2+1>=e.width||!Number.isFinite(stepHeight)||stepHeight<e.riser)throw Error('invalid movement limits');
 const start=equal(from,e.a)?0:1;
 const s={x:0,z:start?e.length:0,y:start?e.rise:0,time:0,platformY:clamp(initialLiftY,0,e.rise),targetY:clamp(initialLiftY,0,e.rise),exit:null,boarded:false,blocked:false};
 const gate=elevatorKeys(e);
 let accumulator=0;
 function tick(input,dt){
  s.time+=dt;s.blocked=false;const prev=s.y,walk=clamp(+input.forward||0,-1,1),lat=clamp(+input.lateral||0,-1,1);
  s.x=clamp(s.x+lat*1.6*dt,-e.width/2+.28+playerRadius,e.width/2-.28-playerRadius);
  if(e.type==='lift'){
   if(input.call===0||input.call===1)s.targetY=input.call?e.rise:0;
   s.platformY+=clamp(s.targetY-s.platformY,-1.15*dt,1.15*dt);
   const pos=clamp(s.z+walk*2.0*dt,0,e.length);
   const aOpen=Math.abs(s.platformY)<1e-7,bOpen=Math.abs(s.platformY-e.rise)<1e-7;
   let nz=pos;
   if(s.z<=gate.a&&pos>gate.a&&!aOpen){nz=Math.min(pos,gate.a);s.blocked=true;}
   if(s.z>=gate.b&&pos<gate.b&&!bOpen){nz=Math.max(pos,gate.b);s.blocked=true;}
   if(s.z>gate.a&&s.z<gate.b&&pos<=gate.a&&!aOpen){nz=gate.a+.001;s.blocked=true;}
   if(s.z>gate.a&&s.z<gate.b&&pos>=gate.b&&!bOpen){nz=gate.b-.001;s.blocked=true;}
   s.z=nz;s.boarded=s.z>gate.a&&s.z<gate.b;
  }else{
   const moving=e.type==='escalator'&&s.z>e.landing&&s.z<e.landing+e.run?.55:0;
   s.z=clamp(s.z+(walk*2.0+moving)*dt,0,e.length);
  }
  s.y=supports(e,s);
  if(e.type!=='lift'&&Math.abs(s.y-prev)>stepHeight+1e-7)throw Error('stepHeight violated');
  if((s.z<=0&&walk<0)||(s.z>=e.length&&walk>0))s.exit=s.z<=0?e.a:e.b;
 }
 return {edge:e,state:s,tick(input={},dt=1/60){
  if(!Number.isFinite(dt)||dt<0||dt>.5)throw Error('invalid delta');
  accumulator=Math.min(accumulator+dt,4/60);if(s.exit)return s;while(accumulator>=1/60-1e-10){tick(input,1/60);if(s.exit){accumulator=0;break;}accumulator-=1/60;}return s;
 },resetExit(){s.exit=null;},snapshot(){return {x:s.x,z:s.z,y:s.y,time:s.time,platformY:s.platformY,targetY:s.targetY,boarded:s.boarded};},
 restore(v){if(!v||!['x','z','y','time','platformY','targetY'].every(k=>Number.isFinite(v[k]))||v.z<0||v.z>e.length||Math.abs(v.x)>e.width/2-.28-playerRadius||v.platformY<0||v.platformY>e.rise||v.targetY<0||v.targetY>e.rise||Math.abs(v.y-supports(e,v))>1e-6)throw Error('invalid snapshot');Object.assign(s,v,{exit:null,blocked:false});accumulator=0;return s;}};
}
function createMeshes(THREE,e,materialFactory=(role)=>new THREE.MeshStandardMaterial({color:role==='rail'?0x504c49:role==='gate'?0x555660:0x68625c,roughness:.82})){
 const group=new THREE.Group(), mats=Object.create(null), boxes=[],moving=[], gateMeshes=[];
 group.name='META connected transit '+e.type;
 function box(role,x,y,z,w,h,d,dynamic=false){
  if(!mats[role])mats[role]=materialFactory(role,e);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[role]);
  mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
  boxes.push({role,mesh,w,h,d,dynamic});return mesh;
 }
 const deck=(z,w,y,d)=>box('deck',0,y-.12,z,w,.24,d+.0002);
 deck(e.landing/2,e.width,0,e.landing);deck(e.length-e.landing/2,e.width,e.rise,e.landing);
 if(e.type==='stairs'||e.type==='escalator'){
  const movingSteps=e.type==='escalator',N=e.steps+(movingSteps?1:0);
  for(let i=0;i<N;i++){const mesh=box('deck',0,-.12+i*e.riser,e.landing+(i+.5)*e.tread,e.width,.24,e.tread,movingSteps);if(movingSteps)moving.push(mesh);}
 }else if(e.type==='lift'){
  const m=deck(e.landing+e.run/2,e.width,0,e.run);moving.push(m);
  for(const z of [e.landing,e.landing+e.run])gateMeshes.push(box('gate',0,1.0,z,e.width,2,.12,true));
 }else deck(e.landing+e.run/2,e.width,0,e.run);
 // Rail segments follow physical support. Uprights spaced lengthwise; no collision envelope intrusions.
 for(let i=0;i<=Math.ceil(e.length);i++){
  const z=e.length*i/Math.ceil(e.length);
  if(e.type==='lift'&&z>e.landing&&z<e.landing+e.run)continue;
  const y=e.type==='lift'?(z<=e.landing?0:e.rise):stairSupport(e,z,0);
  for(const side of [-1,1])box('rail',side*(e.width/2-.1),y+.5,z,.13,1,.13);
 }
 // continuous inclined handrail, independent of stepping treads.
 for(const sign of [-1,1]){
  let segments=e.type==='lift'?[[0,e.landing,0,0],[e.landing+e.run,e.length,e.rise,e.rise]]:[[0,e.landing,0,0],[e.landing,e.landing+e.run,0,e.rise],[e.landing+e.run,e.length,e.rise,e.rise]];
  for(const [a,b,y0,y1] of segments){const dz=b-a,dy=y1-y0,len=Math.hypot(dz,dy);if(len<1e-8)continue;
   const m=box('rail',sign*(e.width/2-.1),(y0+y1)/2+1.0,(a+b)/2,.12,.12,len);m.rotation.x=-Math.atan2(dy,dz);}
 }
 // Architecture differs by actual topology: vaulted cross-ribs, gallery side columns and transverse upper beams;
 // bridge stays open to the sky. These pieces are a local source-facing framework, not an approved art grade.
 if(e.type==='vault'||e.type==='gallery'){for(let j=0;j<=Math.ceil(e.run/3);j++){
  const z=e.landing+j*e.run/Math.ceil(e.run/3), x=e.width/2-.13;
  if(e.type==='gallery'){for(const side of [-1,1])box('wall',side*x,1.7,z,.22,3.4,.34);box('trim',0,3.35,z,e.width,.18,.26);}
  else {const radius=e.width/2-.12;for(const side of [-1,1])box('wall',side*radius,1.15,z,.23,2.3,.34);for(let k=0;k<8;k++){const theta=(k+.5)*Math.PI/8;
  const m=box('trim',radius*Math.cos(theta),2.3+radius*Math.sin(theta),z,2*radius*Math.sin(Math.PI/16)+.02,.20,.34);m.rotation.z=theta+Math.PI/2;
  }}
 }}
 function update(state){
  if(e.type==='lift'){moving[0].position.y=state.platformY-.12;
   gateMeshes[0].visible=Math.abs(state.platformY)>1e-7;gateMeshes[1].visible=Math.abs(state.platformY-e.rise)>1e-7;gateMeshes[1].position.y=e.rise+1;
  }else if(e.type==='escalator'){
   const phase=imod(state.time*.55,e.tread);for(let i=0;i<moving.length;i++){const raw=(i-1)*e.tread+phase,L=clamp(raw,0,e.run),R=clamp(raw+e.tread,0,e.run);const m=moving[i];m.visible=R-L>1e-8;m.scale.z=Math.max(0,R-L)/e.tread;m.position.z=e.landing+(L+R)/2;m.position.y=L*e.riser/e.tread-.12;}
  }
 }
 update({time:0,platformY:0});return {group,boxes,materials:mats,update,dispose(){for(const q of boxes)q.mesh.geometry.dispose();/* caller owns supplied materials */}};
}
/* Actual six-port walkable hub; the vertical branch entrances are horizontal doors to a rising/falling connector (not teleports). */
function hubPorts(t,seed='META-tower-R1'){
 const h=6, specs=[['x',1,h,0],['x',-1,-h,0],['z',1,0,h],['z',-1,0,-h],['y',1,3,h],['y',-1,-3,-h]];
 return specs.map(([axis,sign,x,z])=>Object.freeze({axis,sign,x,z,side:Math.abs(x)===h?'x':'z',width:2.2,edge:edge(t,axis,sign,seed)}));
}
function createHub(THREE,t,materialFactory,seed){
 const ports=hubPorts(t,seed),group=new THREE.Group(),boxes=[],mats={};
 const defaultFactory=role=>new THREE.MeshStandardMaterial({color:role==='deck'?0x55504d:role==='trim'?0x776553:0x454347,roughness:.84});const f=materialFactory||defaultFactory;
 function box(role,x,y,z,w,h,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[role]??=f(role,{type:'hub',ports}));m.position.set(x,y,z);group.add(m);boxes.push({mesh:m,role,w,h,d});return m;}
 box('deck',0,-.12,0,12,.24,12.0002);
 for(const side of ['x','z'])for(const sign of [-1,1]){
  const ps=ports.filter(p=>p.side===side&&Math.sign(p[side])===sign).sort((a,b)=>a[side==='x'?'z':'x']-b[side==='x'?'z':'x']);let begin=-6;
  function wall(l,r){if(r-l<=1e-7)return;const a=(l+r)/2;if(side==='x')box('wall',sign*6,1.55,a,.30,3.1,r-l);else box('wall',a,1.55,sign*6,r-l,3.1,.30);}
  for(const p of ps){const a=p[side==='x'?'z':'x'];wall(begin,a-p.width/2);begin=a+p.width/2;
   if(side==='x')box('trim',sign*6,2.87,a,.4,.42,p.width);
   else box('trim',a,2.87,sign*6,p.width,.42,.4);
  }wall(begin,6);
 }
 return {group,ports,boxes,dispose(){for(const m of boxes)m.mesh.geometry.dispose();}};
}
function createHubController(t,{seed,playerRadius=.28,start=[0,0]}={}){
 if(playerRadius<=0||playerRadius>=1.1)throw Error('invalid hub radius');
 const ports=hubPorts(t,seed),s={x:start[0],z:start[1],y:0,exit:null};
 function tick(dx,dz,dt=1/60){if(s.exit)return s;if(!Number.isFinite(dt)||dt<=0||dt>.1)throw Error('invalid hub dt');let a=+dx||0,b=+dz||0,n=Math.max(1,Math.hypot(a,b));a=a/n*2*dt;b=b/n*2*dt;
  let X=s.x+a,Z=s.z+b;
  for(const side of ['x','z'])for(const sign of [-1,1]){
   const v=side==='x'?X:Z,parallel=side==='x'?Z:X,other=side==='x'?'z':'x';
   if(v*sign<=6-playerRadius)continue;
   const p=ports.find(q=>q.side===side&&Math.sign(q[side])===sign&&Math.abs(parallel-q[other])<=q.width/2-playerRadius);
   if(p){if(v*sign>=6){s.exit=p;if(side==='x')X=sign*6;else Z=sign*6;}}
   else if(side==='x')X=sign*(6-playerRadius);else Z=sign*(6-playerRadius);
  }
  if(Math.abs(X)>6||Math.abs(Z)>6)throw Error('hub wall tunnelling');s.x=X;s.z=Z;return s;
 }
 return {state:s,ports,tick};
}
const META_TRANSIT={tile,key,equal,offset,edge,neighbors,sceneType,localPosition,BoundedCache,createController,createMeshes,stairSupport,hubPorts,createHub,createHubController};
if(typeof module!=='undefined')module.exports=META_TRANSIT;else g.META_TRANSIT=META_TRANSIT;
})(typeof globalThis!=='undefined'?globalThis:this);
