/* Original additive seam geometry and controller adapter. Frozen Transit R1 source is untouched.
   Works only on the procedural hub/connector boundary; source iframe handoffs are not covered. */
(function(g){
'use strict';
const DEPTH=1.8,THROAT=1.55,HALF=1.10,MAX_OUTER=1.47,WALL=.16,DT=1/60;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const signOf=(T,e,from)=>T.equal(from,e.a)?1:T.equal(from,e.b)?-1:(()=>{throw Error('not endpoint')})();
function params(e,r=.28){
 if(!Number.isFinite(r)||r<=0||r>=HALF||!Number.isFinite(e.width)||e.width<2.8||e.landing!==DEPTH||e.length<DEPTH*2)throw Error('invalid seam envelope');
 const endHalf=Math.min(e.width/2-.28,MAX_OUTER-WALL),floorHalf=Math.min(e.width/2,MAX_OUTER),cap=HALF-r,endCap=endHalf-r,global=e.width/2-.28-r;
 return {depth:DEPTH,throat:THROAT,half:HALF,endHalf,floorHalf,cap,endCap,global,r};
}
function halfAt(P,d){return d<=THROAT?HALF:d<=DEPTH?HALF+(P.endHalf-HALF)*(d-THROAT)/(DEPTH-THROAT):P.global+P.r;}
function lateralCap(e,z,r=.28){const P=params(e,r),d=Math.min(z,e.length-z);return halfAt(P,d)-r;}
function basisHub(T,p){
 const n=p.side==='x'?new T.Vector3(Math.sign(p.x),0,0):new T.Vector3(0,0,Math.sign(p.z)),up=new T.Vector3(0,1,0),right=up.clone().cross(n);
 const m=new T.Matrix4().makeBasis(right,up,n);m.setPosition(p.x,0,p.z);return m;
}
function basisConnector(THREE,T,e,from){const sigma=signOf(T,e,from);return new THREE.Matrix4().set(sigma,0,0,0,0,1,0,sigma===1?0:e.rise,0,0,sigma,sigma===1?0:e.length,0,0,0,1);}
function mount(group,m){group.matrixAutoUpdate=false;group.matrix.copy(m);group.matrixWorldNeedsUpdate=true;}
function buildSleeve(THREE,e,factory,{extent=1.42}={}){
 if(THREE.REVISION!=='160'||typeof factory!=='function'||extent<=0)throw Error('requires exact Three r160 / host source materials');
 const P=params(e),group=new THREE.Group(),batches={},geometries=[],parts=[],stats={draws:0,triangles:0,bytes:0,parts:0};group.name='Shared physical seam';
 const materialRole=role=>factory(role,{type:'hub'});
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 // Closed convex prisms entirely inside d [0,1.8]. Flat face normals, metric UV.
 // Every face uses 4 vertices, exact same index/float buffers per seam recipe.
 function solid(role,label,verts,faces){
  const batch=batches[role]??={p:[],n:[],uv:[],idx:[]};
  const b=new THREE.Box3();for(const v of verts)b.expandByPoint(v);parts.push({role,label,box:b});stats.parts++;
  const center=verts.reduce((a,v)=>a.add(v),V(0,0,0)).multiplyScalar(1/verts.length);
  for(let face of faces){let vv=face.map(i=>verts[i]);let normal=vv[1].clone().sub(vv[0]).cross(vv[2].clone().sub(vv[0])).normalize();if(normal.dot(vv[0].clone().sub(center))<0){vv=vv.reverse();normal=vv[1].clone().sub(vv[0]).cross(vv[2].clone().sub(vv[0])).normalize();}
   const u=vv[1].clone().sub(vv[0]).normalize(),v=normal.clone().cross(u),origin=vv[0],first=batch.p.length/3;
   for(const p of vv){let q=p.clone().sub(origin);batch.p.push(...p.toArray());batch.n.push(...normal.toArray());batch.uv.push(q.dot(u)/extent,q.dot(v)/extent);}
   for(let j=1;j<vv.length-1;j++)batch.idx.push(first,first+j,first+j+1);
  }
 }
 const faces=[[0,1,2,3],[4,5,6,7],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]];
 function wall(side,d0,d1,lo0,lo1,thick,y0,y1,role,label){
  const vv=[V(side*lo0,y0,d0),V(side*(lo0+thick),y0,d0),V(side*(lo1+thick),y0,d1),V(side*lo1,y0,d1),V(side*lo0,y1,d0),V(side*(lo0+thick),y1,d0),V(side*(lo1+thick),y1,d1),V(side*lo1,y1,d1)];
  solid(role,label,vv,faces);
 }
 function box(role,label,x0,x1,y0,y1,z0,z1){solid(role,label,[V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1),V(x0,y1,z0),V(x1,y1,z0),V(x1,y1,z1),V(x0,y1,z1)],faces);}
 // One exact shared deck. Candidate wrapper hides only its equivalent original landing mesh.
 box('deck','shared level landing',-P.floorHalf,P.floorHalf,-.24,0,0,DEPTH+.0001);
 for(const side of [-1,1]){
  wall(side,0,THROAT,HALF,HALF,WALL,0,2.58,'wall','straight throat wall');
  wall(side,THROAT,DEPTH,HALF,P.endHalf,WALL,0,2.58,'wall','widening wall');
  // flush coping/aged steel bands outside clear envelope (never inward of wall)
  for(const z of [.18,.66,1.17])wall(side,z,z+.075,HALF,HALF,WALL+.008,.08,2.58,'gate','riveted upright');
  wall(side,.04,THROAT,HALF,HALF,WALL+.006,.18,.31,'trim','base band');
 }
 box('wall','roof',-P.floorHalf,P.floorHalf,2.58,2.77,0,DEPTH);
 for(const z of [.22,.74,1.34])box('trim','roof rib',-P.floorHalf,P.floorHalf,2.42,2.58,z,z+.105);
 // Shape is per edge width; both sides of the same seam use exact same builder/role policy.
 for(const role of ['deck','wall','gate','trim']){const b=batches[role];if(!b)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setIndex(new THREE.Uint16BufferAttribute(b.idx,1));geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,materialRole(role));mesh.name='shared seam '+role;mesh.userData.role=role;mesh.receiveShadow=true;group.add(mesh);geometries.push(geo);stats.draws++;stats.triangles+=geo.index.count/3;stats.bytes+=geo.index.array.byteLength+Object.values(geo.attributes).reduce((s,a)=>s+a.array.byteLength,0);}
 return {group,P,parts,stats,dispose(){group.removeFromParent();for(const geo of geometries)geo.dispose();}};
}
function mountHubSleeves(THREE,hub,factory){
 if(hub.ports?.length!==6)throw Error('six-port hub required');const children=hub.ports.map(p=>{const b=buildSleeve(THREE,p.edge,factory);mount(b.group,basisHub(THREE,p));hub.group.add(b.group);return {p,...b};});
 return {children,dispose(){for(const b of children)b.dispose();}};
}
function mountConnectorSleeves(THREE,T,e,base,factory){
 const landings=base.boxes.filter(q=>q.role==='deck'&&(Math.abs(q.mesh.position.z-e.landing/2)<1e-6||Math.abs(q.mesh.position.z-(e.length-e.landing/2))<1e-6));
 if(landings.length!==2)throw Error('exact two original landing decks required');
 const landingRails=base.boxes.filter(q=>q.role==='rail'&&(q.mesh.position.z<=e.landing+1e-7||q.mesh.position.z>=e.length-e.landing-1e-7));
 const hidden=[...landings,...landingRails],old=hidden.map(p=>p.mesh.visible);for(const p of hidden)p.mesh.visible=false;
 const children=[e.a,e.b].map(from=>{const b=buildSleeve(THREE,e,factory);mount(b.group,basisConnector(THREE,T,e,from));base.group.add(b.group);return {from,...b};});
 return {children,landings,landingRails,dispose(){for(const b of children)b.dispose();for(let i=0;i<hidden.length;i++)hidden[i].mesh.visible=old[i];}};
}
function yawToLocal(yaw,m){const x=Math.sin(yaw),z=Math.cos(yaw),a=m.elements;return Math.atan2(a[0]*x+a[2]*z,a[8]*x+a[10]*z);}
function yawToWorld(yaw,m){const x=Math.sin(yaw),z=Math.cos(yaw),a=m.elements;return Math.atan2(a[0]*x+a[8]*z,a[2]*x+a[10]*z);}
function hubToConnectorPose(THREE,T,port,from,s,view){
 if(!s.exit||s.exit.edge.id!==port.edge.id)throw Error('not actual hub crossing');const H=basisHub(THREE,port),C=basisConnector(THREE,T,port.edge,from),local=new THREE.Vector3(s.x,0,s.z).applyMatrix4(H.clone().invert());
 if(Math.abs(local.z)>1e-7||Math.abs(local.x)>params(port.edge).cap+1e-7)throw Error('outside validated throat');
 const connector=local.clone().applyMatrix4(C),yaw=yawToWorld(yawToLocal(view.yaw,H),C);
 return {x:connector.x,y:connector.y,z:connector.z,yaw,pitch:view.pitch};
}
function connectorToHubPose(THREE,T,port,arrived,s,view){
 if(!s.exit||!T.equal(s.exit,arrived))throw Error('not actual connector exit');const H=basisHub(THREE,port),C=basisConnector(THREE,T,port.edge,arrived),local=new THREE.Vector3(s.x,s.y,s.z).applyMatrix4(C.clone().invert());
 if(Math.abs(local.z)>1e-7||Math.abs(local.y)>1e-7||Math.abs(local.x)>params(port.edge).cap+1e-7)throw Error('outside validated landing');
 const hub=local.clone().applyMatrix4(H),yaw=yawToWorld(yawToLocal(view.yaw,C),H);
 return {x:hub.x,y:hub.y,z:hub.z,yaw,pitch:view.pitch};
}
// Adapter constrains input at 60Hz; no position snaps, no direct state mutation.
function createController(T,e,{from=e.from,playerRadius=.28,stepHeight=.24,initialLiftY=0,pose}={}){
 const P=params(e,playerRadius),base=T.createController(e,{from,playerRadius,stepHeight,initialLiftY});let accumulator=0;
 if(pose){const snap=base.snapshot();if(Math.abs(pose.z-snap.z)>1e-7||Math.abs(pose.y-snap.y)>1e-7||Math.abs(pose.x)>P.cap+1e-7)throw Error('invalid seam arrival pose');base.restore({...snap,x:pose.x});}
 function one(input){
  const s=base.state;let walk=clamp(+input.forward||0,-1,1),lat=clamp(+input.lateral||0,-1,1),xCap=lateralCap(e,s.z,playerRadius),x=clamp(s.x+lat*1.6*DT,-xCap,xCap);
  lat=clamp((x-s.x)/(1.6*DT),-1,1);
  const moving=e.type==='escalator'&&s.z>e.landing&&s.z<e.landing+e.run?.55:0;
  const proposed=clamp(s.z+(walk*2+moving)*DT,0,e.length);
  if(Math.abs(x)>lateralCap(e,proposed,playerRadius)+1e-10){
   // Find last physically admissible point on monotonic local wall segment.
   let lo=0,hi=1;for(let i=0;i<44;i++){const mid=(lo+hi)/2,q=s.z+(proposed-s.z)*mid;if(Math.abs(x)<=lateralCap(e,q,playerRadius)+1e-10)lo=mid;else hi=mid;}
   const z=s.z+(proposed-s.z)*lo;
   walk=clamp(((z-s.z)/DT-moving)/2,-1,1);
  }
  const result=base.tick({...input,forward:walk,lateral:lat},DT);
  if(Math.abs(result.x)>lateralCap(e,result.z,playerRadius)+2e-7)throw Error('seam collision constraint failed');
  return result;
 }
 return {edge:e,state:base.state,tick(input={},dt=DT){if(!Number.isFinite(dt)||dt<0||dt>.5)throw Error('invalid delta');accumulator=Math.min(accumulator+dt,4*DT);while(accumulator>=DT-1e-10&&!base.state.exit){one(input);accumulator-=DT;}if(base.state.exit)accumulator=0;return base.state;},snapshot:()=>base.snapshot(),restore(s){if(!s||Math.abs(s.x)>lateralCap(e,s.z,playerRadius)+1e-7)throw Error('invalid seam snapshot');base.restore(s);accumulator=0;return base.state;},resetExit(){base.resetExit();accumulator=0;}};
}
// Preserve exact grounded border pose. Suppress spurious zero/tangent outward exit on existing hub boundary;
// caller retains input/view across renderer boundary. Actual directed outward input is still reversible.
function createHubController(T,tile,{seed,playerRadius=.28,pose,port}={}){
 const base=T.createHubController(tile,{seed,playerRadius,start:pose?[pose.x,pose.z]:[0,0]});let entry=pose?port:null;
 if(entry){const n=entry.side==='x'?'x':'z';if(Math.abs(pose[n]-entry[n])>1e-7||Math.abs(pose[n==='x'?'z':'x']-entry[n==='x'?'z':'x'])>HALF-playerRadius+1e-7||Math.abs(pose.y)>1e-7)throw Error('invalid hub arrival');}
 return {state:base.state,ports:base.ports,tick(dx,dz,dt=DT){
  if(entry){const n=entry.side,p=n==='x'?'z':'x',sign=Math.sign(entry[n]),d=n==='x'?dx:dz,parallel=n==='x'?dz:dx,scale=Math.max(1,Math.hypot(dx,dz)),cap=HALF-playerRadius;
   if(base.state[n]*sign>=6-playerRadius-1e-8){
    const margin=1e-8,q=base.state[p],limit=cap-margin;
    // Do not snap an exact valid boundary pose inward when the player is idle or pressing the wall.
    const desired=q+parallel/scale*2*dt;
    let constrained=clamp(desired,entry[p]-limit,entry[p]+limit);
    if(Math.abs(q-entry[p])>limit&&Math.abs(desired-entry[p])>=Math.abs(q-entry[p]))constrained=q;
    const delta=constrained-q;
    // Pass already normalized vector to R1, so its normalization cannot expand a constrained component.
    if(n==='x'){dx=d/scale;dz=delta/(2*dt);}else{dz=d/scale;dx=delta/(2*dt);}
    if(Math.abs(delta)<1e-14&&Math.abs(d)<1e-14)return base.state;
   }
   const s=base.tick(dx,dz,dt);if(s.exit&&d*sign<=0)s.exit=null;if(s[n]*sign<6-playerRadius-1e-7)entry=null;return s;
  }
  return base.tick(dx,dz,dt);
 }};
}
const api={DEPTH,THROAT,HALF,params,lateralCap,basisHub,basisConnector,buildSleeve,mountHubSleeves,mountConnectorSleeves,hubToConnectorPose,connectorToHubPose,createController,createHubController};
if(typeof module!=='undefined')module.exports=api;else g.META_TRANSIT_SEAM_R3=api;
})(typeof globalThis!=='undefined'?globalThis:this);
