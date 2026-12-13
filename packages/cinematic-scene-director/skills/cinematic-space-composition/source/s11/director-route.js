// S11 production route. The S10 look remains available unchanged as view 8.
// One scene clock; separate authored framing for the two mobile orientations.
const EVENT_MODE=11,FIRST_GALLERY=12,LAST_GALLERY=20,SHOT_VIEW=[11,12,13,14,15,16,17,18,19,20,8,9,10,0,1,2,3,4,5,6,7];
const EXTRA_IDS=['S10','S11','S12','S13','S14','S15','S16','S05','S06'];
// [x,y,depth,size,roll,parallax]; size in normalized half-span units.
const EXTRAS_LAND=[
 [.51,.46,27,2.17,.21,.88], [.98,-.86,19,3.25,-.87,1.20], [-.71,-.48,16,1.49,.38,1.32],
 [.76,-.34,21,3.55,-.60,1.10], [-.56,-.19,20,1.32,.30,.92], [-.56,-.19,20,1.32,.30,.92], [0,0,1,1,0,0], [.96,-.37,27,3.32,-.44,1.18], [1.14,-.62,15,5.65,-.52,1.48]
];
const EXTRAS_PORT=[
 [.51,.48,27,1.74,.28,.88], [.98,-.93,19,2.65,-.87,1.20], [-.75,-.37,16,1.42,.38,1.32],
 [.84,-.61,21,2.92,-.60,1.10], [-.54,-.36,20,1.18,.30,.92], [-.54,-.36,20,1.18,.30,.92], [0,0,1,1,0,0], [.98,-.38,27,2.62,-.44,1.18], [1.16,-.73,16,4.85,-.50,1.43]
];
let extraAssets={},dustAssets=[],plasmaProgram,plasmaU={},extraEngine,extraEngineU={},cargoArmor,cargoArmorU={},stationRotor,stationRotorProgram,stationRotorU={},shotRoll=0,shotPass=0,shotDeck=0,shotX=0,shotY=0,shotCZ=1,shotFly=0;
const sat=x=>Math.max(0,Math.min(x,1)),ease=x=>{x=sat(x);return x*x*(3-2*x)};
function setShot(now){
 const u=(now%12.8)/12.8,go=ease((u-.03)/.49),back=ease((u-.63)/.35);
 shotPass=go*(1-back);shotRoll=.10-.23*shotPass+.045*Math.sin(u*6.283185307);
 shotDeck=.58-.83*shotPass;shotX=.12-.31*shotPass;shotY=-.19+.15*shotPass;
 shotCZ=1-.12*Math.sin(u*6.283185307);shotFly=Math.sin(u*6.283185307);
}
function extraProgram(v,f,keys){
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return [p,Object.fromEntries(keys.map(k=>[k,gl.getUniformLocation(p,k)]))];
}
function extraRaw(id,hi){
 return id<'S10'?buildGroupD(id,hi):id==='S16'?buildGroupC(id,hi):id>='S13'?buildGroupB(id,hi):buildGroupA(id,hi);
}
function extraNormalize(id,a){
 if(!(a instanceof Float32Array)||a.length<21||a.length%21)throw Error(id+' malformed mesh');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<a.length;i+=7){for(let j=0;j<7;j++)if(!Number.isFinite(a[i+j]))throw Error(id+' nonfinite mesh');for(let j=0;j<3;j++){const q=a[i+j];lo[j]=Math.min(lo[j],q);hi[j]=Math.max(hi[j],q);}}
 const k=2/Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);
 // The engine and jet share authored socket-local coordinates supplied by group B.
 if(id==='S14'||id==='S15'||id==='S05')return a;
 for(let i=0;i<a.length;i+=7)for(let j=0;j<3;j++)a[i+j]=(a[i+j]-(lo[j]+hi[j])*.5)*k;
 return a;
}
function extraUpload(a){
 const va=gl.createVertexArray(),v=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
 for(const [i,n,o] of ATTR_LAYOUT){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)}
 return {va,n:a.length/7};
}
const ATTR_LAYOUT=[[0,3,0],[1,3,12],[2,1,24]];
function buildExtraDust(data,variant){
 const asset=extraUpload(data),attrs=[];
 const batch=buildGroupC.instances.filter(a=>a.variant===variant);
 for(const a of batch)attrs.push(a.x,a.y,a.z,a.k,a.rx,a.ry,a.rz,a.rate,a.px,a.py,a.phase);
 const b=gl.createBuffer();gl.bindVertexArray(asset.va);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(attrs),gl.STATIC_DRAW);
 for(const [i,n,o] of [[3,4,0],[4,4,16],[5,3,32]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,o);gl.vertexAttribDivisor(i,1)}
 asset.count=batch.length;return asset;
}
let debrisProgram,debrisU={};
const extraDustVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float mat;
layout(location=3) in vec4 place; layout(location=4) in vec4 spin; layout(location=5) in vec3 portraitXYPhase;
uniform vec2 res; uniform float time,dist,turn,travel,portraitFlag,aspectZoom; uniform vec2 pan;
out vec3 pos,N,world; flat out int material;
vec3 xrot(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 yrot(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 zrot(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
void main(){
 pos=p; material=int(mat+.5);
 float t=time*spin.w;vec3 rot=vec3(spin.x+t*.44,spin.y+t*.29,spin.z+t*.39+turn);
 float z=place.z*aspectZoom*(1.-.18*travel);vec2 h=mix(place.xy,portraitXYPhase.xy,portraitFlag)+.015*vec2(sin(t+portraitXYPhase.z)-sin(portraitXYPhase.z),cos(.7*t+portraitXYPhase.z)-cos(portraitXYPhase.z));
 float gain=mix(1.4,.32,smoothstep(10.,62.,place.z));h+=pan*gain;
 h=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*h;
 float sm=min(res.x,res.y);
 vec3 shift=vec3(h*z*res/sm/2.15,dist-z);
 world=zrot(yrot(xrot(p,rot.x),rot.y),rot.z)*place.w+shift;
 N=zrot(yrot(xrot(n,rot.x),rot.y),rot.z);
 float zz=dist-world.z;gl_Position=vec4(world.xy*2.15*sm/res,zz-.4,zz);
}`;
function setupExtras(){
 extraAssets={};for(const id of EXTRA_IDS)extraAssets[id]=[true,false].map(h=>extraUpload(extraNormalize(id,extraRaw(id,h))));
 dustAssets=[true,false].map(h=>Array.from({length:7},(_,v)=>{const id='S16:'+v;return buildExtraDust(buildGroupC(id,h),v);}));
 [debrisProgram,debrisU]=extraProgram(extraDustVS,hullFS,['res','time','dist','quality','tint','turn','travel','portraitFlag','aspectZoom','pan']);
 const hullKeys=['res','time','dist','quality','composed','placement','attitude','tint'];
 [plasmaProgram,plasmaU]=extraProgram(groupBPlasmaVS,groupBPlasmaFS,['res','time','dist','placement','attitude','thrust','quality']);
 [extraEngine,extraEngineU]=extraProgram(hullVS,groupBEngineFS(hullFS),[...hullKeys,'thrust']);
 [cargoArmor,cargoArmorU]=extraProgram(hullVS,hullFS.replace('vec3(.22,.104,.055)','vec3(.35,.245,.091)'),hullKeys);
 stationRotor=[true,false].map(h=>extraUpload(buildGroupD('S05R',h)));
 const rv=hullVS.replace('uniform vec3 attitude;','uniform vec3 attitude;uniform float rotorSpin;')
  .replace('void main(){pos=p;', 'void main(){vec3 rp=ry3(p,rotorSpin),rn=ry3(n,rotorSpin);pos=p;')
  .replace('rot(p);N=rot(n);','rot(rp);N=rot(rn);').replace('rx3(p,attitude.x)','rx3(rp,attitude.x)').replace('rx3(n,attitude.x)','rx3(rn,attitude.x)');
 [stationRotorProgram,stationRotorU]=extraProgram(rv,hullFS,[...hullKeys,'rotorSpin']);

 gl.bindVertexArray(vao);
}
function drawDustCinematic(portrait){
 gl.useProgram(debrisProgram);const u=debrisU;
 gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,50);gl.uniform1f(u.quality,scale);
 gl.uniform3f(u.tint,.83,1.,1.12);gl.uniform1f(u.turn,shotRoll);gl.uniform1f(u.travel,shotPass);gl.uniform1f(u.aspectZoom,zoom*shotCZ);
 gl.uniform1f(u.portraitFlag,portrait?1:0);gl.uniform2f(u.pan,shotX+yaw*.11,shotY-pitch*.10);const level=dustAssets[scale>=.7?0:1];for(let i=0;i<level.length;i++){const a=level[i];gl.bindVertexArray(a.va);gl.drawArraysInstanced(gl.TRIANGLES,0,a.n,a.count);}
}
const cargoSocketBasis=new Float64Array(7),stationSocketBasis=new Float64Array(7);
function extraPose(i,portrait,set,u,side=0,save=null){
 const a=(portrait?EXTRAS_PORT:EXTRAS_LAND)[i],j=i===5?4:i,w=t*(.11+j*.023)+j*1.173;
 const x=a[0]+Math.sin(w)*.048+side*.028,y=a[1]+Math.cos(w*.73)*.065+side*.049;
 set(u,x,y,a[2]+Math.sin(w*.4)*.35,a[3],.28+Math.sin(w)*.19,.47+Math.sin(w*.86)*.20+(i===2?t*.16:0),a[4]+Math.cos(w)*.12+(i===2?t*.22:0),a[5],save);
}
// Engines are rigid children of the armored cargo pod. Both the nozzle and the volume
// consume the same socket; local -X points down the plume. Fixed separation cannot drift.
function extraMounted(u,v,dx,dy,dz,k,spin=0){
 const ca=Math.cos(v[4]),sa=Math.sin(v[4]),cb=Math.cos(v[5]),sb=Math.sin(v[5]),cc=Math.cos(v[6]),sc=Math.sin(v[6]);
 const yy=dy*ca-dz*sa,zz=dy*sa+dz*ca,xx=dx*cb+zz*sb;
 gl.uniform4f(u.placement,v[0]+xx*cc-yy*sc,v[1]+xx*sc+yy*cc,v[2]-dx*sb+zz*cb,k);
 gl.uniform3f(u.attitude,v[4],v[5],v[6]+spin);
}
function drawMountedSocket(u,side){
 const v=cargoSocketBasis,k=v[3]*.17;
 extraMounted(u,v,-v[3]*.94-k*2.98,-v[3]*.10,side*v[3]*.25,k);
}
function drawStationRotor(prep,v,mesh){
 const u=stationRotorU,k=v[3];prep(stationRotorProgram,u);gl.uniform3f(u.tint,.94,1.,1.08);
 gl.uniform1f(u.rotorSpin,t*.91);extraMounted(u,v,.44*k,.195*k,-.015*k,k);mesh(stationRotor[scale>.66?0:1]);
}
const OPAQUE_EXTRAS=[0,2,3,4,7,1,8];
function drawExtraMetal(portrait,prep,set,mesh){
 drawDustCinematic(portrait);prep(hullProgram,hullU);
 for(const i of OPAQUE_EXTRAS){const id=EXTRA_IDS[i],a=extraAssets[id][i===4||scale<.67?1:0];
 if(i===4){prep(extraEngine,extraEngineU);gl.uniform3f(extraEngineU.tint,.94,1.,1.05);for(const side of [-1,1]){gl.uniform1f(extraEngineU.thrust,groupBThrottle(t,side*.18));drawMountedSocket(extraEngineU,side);mesh(a);}prep(hullProgram,hullU);}
 else if(i===0){prep(cargoArmor,cargoArmorU);gl.uniform3f(cargoArmorU.tint,.94,1.,1.04);extraPose(i,portrait,set,cargoArmorU,0,cargoSocketBasis);mesh(a);prep(hullProgram,hullU);}
 else{gl.uniform3f(hullU.tint,.87,.97,1.08);
 if(i===7)extraPose(i,portrait,set,hullU,0,stationSocketBasis);
 else if(i===1){let v=stationSocketBasis,k=v[3]*.74;extraMounted(hullU,v,-v[3]*.77-k*.82,-v[3]*.12,v[3]*.03,k);}
 else extraPose(i,portrait,set,hullU);
 mesh(a);}

 }
}
function drawExtraPlasma(portrait,prep,set,mesh){
 prep(plasmaProgram,plasmaU);gl.blendFunc(gl.ONE,gl.ONE);for(const side of [-1,1]){gl.uniform1f(plasmaU.thrust,groupBThrottle(t,side*.18));drawMountedSocket(plasmaU,side);mesh(extraAssets.S15[scale>.66?0:1]);}gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
}
function drawExtraGallery(id){
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
 let isJet=id==='S15',d=3.6*zoom,tilt=.44+pitch*.65,spin=.42+yaw*.82+.17*Math.sin(t*.3),roll=.23,prev=(p,u)=>{gl.useProgram(p);gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,d);gl.uniform1f(u.quality,scale);gl.uniform1f(u.composed,1);gl.uniform4f(u.placement,0,0,0,1);gl.uniform3f(u.attitude,tilt,spin,roll);};
 const isEngine=id==='S14'||isJet;
 if(isEngine){d=(isJet?11.2:8.4)*zoom;spin+=isJet?.14:.62;}
 if(id==='S13')spin-=.57;
 if(id==='S12'){tilt=-.13+pitch*.65;spin=-.27+yaw*.82+.12*Math.sin(t*.3);roll=.10;}
 if(id==='S06')d=(c.height>c.width?3.45:2.98)*zoom;
 const metal=isEngine?extraEngine:id==='S10'?cargoArmor:hullProgram,u=isEngine?extraEngineU:id==='S10'?cargoArmorU:hullU;
 prev(metal,u);gl.uniform3f(u.tint,.92,1.,1.07);
 let m=extraAssets[isJet?'S14':id][0];gl.bindVertexArray(m.va);
 if(isJet){for(const side of [-1,1]){gl.uniform1f(u.thrust,groupBThrottle(t,side*.18));gl.uniform4f(u.placement,.9,side*1.12,0,1);gl.drawArrays(gl.TRIANGLES,0,m.n);}}
 else{if(isEngine)gl.uniform1f(u.thrust,groupBThrottle(t));gl.drawArrays(gl.TRIANGLES,0,m.n);}
 if(id==='S05'){const v=stationSocketBasis;v.set([0,0,0,1,tilt,spin,roll]);drawStationRotor(prev,v,a=>{gl.bindVertexArray(a.va);gl.drawArrays(gl.TRIANGLES,0,a.n);});}
 if(isJet){prev(plasmaProgram,plasmaU);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);m=extraAssets.S15[0];gl.bindVertexArray(m.va);for(const side of [-1,1]){gl.uniform1f(plasmaU.thrust,groupBThrottle(t,side*.18));gl.uniform4f(plasmaU.placement,.9,side*1.12,0,1);gl.drawArrays(gl.TRIANGLES,0,m.n);}gl.depthMask(true);gl.disable(gl.BLEND);}
 gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao);
}
