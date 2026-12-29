// Original architecture detail C30. Closed radial swept solids, true attachment to existing steel chord;
// no texture photographs, no silhouette-only lines, no change to camera or sources.
export function installHangingCableSource(T,root,materials,{addProp,colliders,legacy,enabled=true}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),ray=new T.Raycaster(),roots=[],records=[],parts=[];
 const wire=materials.pipe.clone();wire.name='C30 wet corroded cable mantle';wire.vertexColors=true;wire.color.setHex(0x6d6b60);
 const fitting=materials.grille.clone();fitting.name='C30 oxidized wrought cable attachments';fitting.vertexColors=true;fitting.color.setHex(0x7c6750);
 const ceramic=new T.MeshStandardMaterial({name:'C30 stained glazed ceramic insulator',color:0x635f4c,roughness:.47,metalness:.07,vertexColors:true});
 const copper=materials.pipe.clone();copper.name='C30 bare oxidized copper terminal';copper.vertexColors=true;copper.color.setHex(0x975c39);
 // Share exact full-768 procedural legacy maps already installed in both Atlas modes.
 // No extra texture allocation, no reduction of existing source maps, distinct PBR response.
 for(const [m,role,metal] of [[wire,'roof-iron',.42],[fitting,'rail-fastener',.58],[copper,'rail-web',.61]]){
 const set=legacy.sets.get(role);if(!set)throw Error('C30 requires actual full-resolution source maps '+role);
 m.map=set.map;m.roughnessMap=set.roughnessMap;m.normalMap=set.normalMap;m.metalnessMap=null;m.metalness=metal;m.roughness=.85;m.normalScale.set(.5,.5);}
 const prior=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&!o.userData.flexible&&!o.material?.name?.startsWith('localized old room glow'))prior.push({o,b:new T.Box3().setFromObject(o,true)});});
 let triChecks=0;
 function triangles(o,fn){let g=o.geometry,p=g.attributes.position,ix=g.index?.array,n=ix?.length??p.count;for(let i=0;i<n;i+=3){let a=V().fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(o.matrixWorld),b=V().fromBufferAttribute(p,ix?ix[i+1]:i+1).applyMatrix4(o.matrixWorld),c=V().fromBufferAttribute(p,ix?ix[i+2]:i+2).applyMatrix4(o.matrixWorld);fn(a,b,c);}}
 function contact(a,b){let A=[],B=[];triangles(a,(...p)=>A.push({p,b:new T.Box3().setFromPoints(p)}));triangles(b,(...p)=>B.push({p,b:new T.Box3().setFromPoints(p)}));let n=0;const r=new T.Ray(),h=V(),d=V();function edge(p,q,t){d.subVectors(q,p);let len=d.length();if(len<1e-9)return false;r.set(p,d.multiplyScalar(1/len));let s=r.intersectTriangle(...t,false,h);return !!s&&s.distanceTo(p)<=len+1e-7}
 for(const u of A)for(const v of B){if(!u.b.intersectsBox(v.b))continue;triChecks++;if([0,1,2].some(i=>edge(u.p[i],u.p[(i+1)%3],v.p)||edge(v.p[i],v.p[(i+1)%3],u.p)))n++;}return n;}
 function sweep(parent,path,radii,mat,name,seed=0,sides=10){
  let pos=[],uv=[],col=[],ix=[],dist=0,last=null;
  for(let k=0;k<path.length;k++){let p=path[k],tan=path[Math.min(path.length-1,k+1)].clone().sub(path[Math.max(0,k-1)]).normalize(),ref=Math.abs(tan.y)>.83?V(1,0,0):up,n=ref.clone().cross(tan).normalize(),b=tan.clone().cross(n).normalize();if(last)dist+=p.distanceTo(last);last=p;
   for(let j=0;j<sides;j++){let a=j/sides*Math.PI*2,rr=radii[k]*(1+.026*Math.sin(j*3.7+k*1.19+seed));let q=p.clone().addScaledVector(n,rr*Math.cos(a)).addScaledVector(b,rr*Math.sin(a));pos.push(...q.toArray());uv.push(seed*.057+j/sides*2*Math.PI*radii[k]*.7,dist*.7+seed*.021);let c=.70+.16*Math.sin(k*.62+j*2.7+seed)+.11*Math.cos(k*.23+j*1.31);col.push(c,c*.94,c*.86);if(k){let u=(k-1)*sides+j,v=(k-1)*sides+(j+1)%sides;ix.push(u,v,u+sides,u+sides,v,v+sides);}}}
  for(let j=1;j<sides-1;j++)ix.push(0,j+1,j,(path.length-1)*sides,(path.length-1)*sides+j,(path.length-1)*sides+j+1);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();let o=new T.Mesh(g,mat);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);parts.push(o);return o;
 }
 function chord(bay,x){let owner=root.getObjectByName('riveted steel roof truss '+bay);let choices=owner.children.filter(o=>o.isMesh&&o.name==='lower curved chord');let q=choices.sort((a,b)=>Math.abs(a.position.x-x)-Math.abs(b.position.x-x))[0];ray.set(V(q.position.x,0,q.position.z),up);ray.near=0;ray.far=20;const hit=ray.intersectObject(q,false)[0];if(!hit)throw Error('no actual underside steel triangle');return {o:q,owner:owner.name,p:hit.point.clone(),face:hit.faceIndex};}
 function fixture(g,anchor,end,tan,seed){let a=anchor.p,d=end.clone().sub(a).normalize();const shaft=sweep(g,[a.clone().addScaledVector(d,-.022),a.clone().addScaledVector(d,.015),a.clone().addScaledVector(d,.054),end.clone().addScaledVector(d,.007)],[.049,.049,.029,.025],fitting,'forged mounting saddle and pin seated into steel',seed,12);
 // stack shaped insulating cream/brown ceramic skirts around actual supporting metal shank.
 const ins=sweep(g,[a.clone().addScaledVector(d,.025),a.clone().addScaledVector(d,.035),a.clone().addScaledVector(d,.046),a.clone().addScaledVector(d,.054),a.clone().addScaledVector(d,.064),a.clone().addScaledVector(d,.074),a.clone().addScaledVector(d,.082),a.clone().addScaledVector(d,.094)],[.024,.044,.044,.024,.040,.040,.024,.024],ceramic,'two ribbed ceramic strain isolator skirts',seed+9,14);
 const sleeve=sweep(g,[end.clone().addScaledVector(tan,-.039),end.clone().addScaledVector(tan,-.024),end.clone().addScaledVector(tan,.031),end.clone().addScaledVector(tan,.043)],[.023,.024,.024,.017],fitting,'crimped worn cable end ferrule',seed+19,12);
 return {shaft,ins,sleeve,anchor,end};}
 function topology(o){const ix=o.geometry.index.array,m=new Map();for(let i=0;i<ix.length;i+=3)for(let [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){let k=Math.min(a,b)+','+Math.max(a,b);m.set(k,(m.get(k)||0)+1)}return [...m.values()].filter(n=>n!==2).length;}
 function build(name,bay,xa,xb,sag,seed,free=false){
 const a=chord(bay,xa),b=free?null:chord(bay,xb),g=new T.Group();g.name='Overhead cable '+name;root.add(g);
 const p=a.p.clone().add(V(0,-.206,0)),q=free?p.clone().add(V(.16,-sag,-.18)):b.p.clone().add(V(0,-.206,0));
 const path=[],radii=[];let len=0,N=free?31:48;
 for(let i=0;i<=N;i++){let t=i/N,u=p.clone().lerp(q,t);if(free){u.x+=.12*Math.sin(t*3.8)*t;u.z+=.09*Math.sin(t*5.1)*t;}else{const k=2.3;u.y-=sag*(Math.cosh(k/2)-Math.cosh(k*(t-.5)))/(Math.cosh(k/2)-1);u.z+=.06*Math.sin(Math.PI*t)*Math.sin(seed);}path.push(u);radii.push((free?.015:.014)*(1+.05*Math.sin(t*21+seed)));if(i)len+=u.distanceTo(path[i-1]);}
 const ta=path[1].clone().sub(p).normalize(),tb=path[N-1].clone().sub(q).normalize(),fA=fixture(g,a,p,ta,seed),fB=b?fixture(g,b,q,tb,seed+13):null;
 const main=sweep(g,path,radii,wire,'closed weathered cable mantle',seed,10);
 let conductor=null;if(free){const q=path[N];let t=q.clone().sub(path[N-1]).normalize();conductor=sweep(g,[q.clone().addScaledVector(t,-.018),q.clone().addScaledVector(t,.017),q.clone().addScaledVector(t,.039)],[.010,.008,.005],copper,'short exposed capped conductor at broken hanging end',seed+31,9);}
 root.updateMatrixWorld(true);
 let mounting=[];for(const f of [fA,fB].filter(Boolean)){
 const supportHits=contact(f.shaft,f.anchor.o),shaftSleeve=contact(f.shaft,f.sleeve),shaftInsulator=contact(f.shaft,f.ins),sleeveCable=contact(f.sleeve,main);
 // Deliberate negative: lift mount down 0.25m, measure the same actual source triangle pair.
 f.shaft.position.y-=.25;f.shaft.updateMatrixWorld(true);const detached=contact(f.shaft,f.anchor.o);f.shaft.position.y+=.25;f.shaft.updateMatrixWorld(true);
 mounting.push({owner:f.anchor.owner,face:f.anchor.face,supportPoint:f.anchor.p.toArray(),end:f.end.toArray(),supportHits,shaftSleeve,shaftInsulator,sleeveCable,detached});
 }
 let matingPairs=[],unexpectedNew=[];const expectedPairs=new Set();for(const f of [fA,fB].filter(Boolean)){for(const [a,b] of [[f.shaft,f.ins],[f.shaft,f.sleeve],[f.shaft,main],[f.sleeve,main]])expectedPairs.add([a.uuid,b.uuid].sort().join('|'));}if(conductor)expectedPairs.add([conductor.uuid,main.uuid].sort().join('|'));for(let i=0;i<g.children.length;i++)for(let j=i+1;j<g.children.length;j++){const a=g.children[i],b=g.children[j],bb1=new T.Box3().setFromObject(a,true),bb2=new T.Box3().setFromObject(b,true);if(!bb1.intersectsBox(bb2))continue;const n=contact(a,b),expected=expectedPairs.has([a.uuid,b.uuid].sort().join('|'));if(n){matingPairs.push({a:a.name,b:b.name,n,expected});if(!expected)unexpectedNew.push({a:a.name,b:b.name,n});}}const conductorHits=conductor?contact(conductor,main):null;
 let checks=0,unexpected=[];g.traverse(o=>{if(!o.isMesh)return;const bb=new T.Box3().setFromObject(o,true);
 for(const old of prior){if(!bb.intersectsBox(old.b))continue;if([fA,fB].filter(Boolean).some(f=>o===f.shaft&&old.o===f.anchor.o))continue;checks++;let n=contact(o,old.o);if(n)unexpected.push({part:o.name,other:old.o.name,n});}});
 let bnd=new T.Box3().setFromObject(g,true),meshes=g.children.length,openEdges=g.children.reduce((s,o)=>s+topology(o),0);
 // Collision volumes are only the actual new meshes, all above player's legal head range.
 let ok=mounting.every(m=>m.supportHits>0&&m.shaftSleeve>0&&m.shaftInsulator>0&&m.sleeveCable>0&&m.detached===0)&&unexpected.length===0&&unexpectedNew.length===0&&(!conductor||conductorHits>0)&&openEdges===0&&bnd.min.y>3.25;
 if(!ok){root.remove(g);for(const o of g.children)o.geometry.dispose();records.push({name,bay,accepted:false,mounting,unexpected,unexpectedNew,matingPairs,conductorHits,checks,openEdges,bounds:[bnd.min.toArray(),bnd.max.toArray()]});return;}
 roots.push(g);addProp(g,true);g.traverse(o=>{if(o.isMesh)prior.push({o,b:new T.Box3().setFromObject(o,true)})});records.push({name,bay,accepted:true,mounting,unexpected,unexpectedNew,matingPairs,conductorHits,checks,openEdges,meshes,lengthM:len,free,minimumY:bnd.min.y,bounds:[bnd.min.toArray(),bnd.max.toArray()],triangles:g.children.reduce((s,o)=>s+o.geometry.index.count/3,0)});
 }
 if(enabled){build('service sag left',3,-2.9,.2,.45,71);build('old power span right',3,3.3,5.5,.38,83);build('broken pendant far right',3,6.45,0,1.22,97,true);build('cut auxiliary pendant',2,5.8,0,.96,127,true);}
 return {roots,probe(){return{enabled,records,accepted:records.filter(r=>r.accepted).length,triChecks,meshCount:roots.reduce((n,g)=>n+g.children.length,0),scope:'actual original underside support triangle, bidirectional edge/triangle pair crossings, negative detached mount; static strained cable only, no speculative fence bank; collision test is local surface not full dynamic physics'}}};
}
