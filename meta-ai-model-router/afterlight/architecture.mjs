import {agedMaterial} from './materials.mjs';
export function buildInterior(THREE,{seed=1,rooms=4}={}){
 const root=new THREE.Group(), colliders=[], doors=[];
 const wall=agedMaterial(THREE,{seed}),wood=agedMaterial(THREE,{seed:seed+1,kind:'wood'});
 const H=3.1,W=2.6,L=4.8,T=.18,D=1.05;
 rooms=Math.max(1,Math.min(12,Math.floor(rooms)||1));
 function box(w,h,d,x,y,z,mat,solid=true,parent=root){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 if(solid)colliders.push(mesh);return mesh;
 }
 const total=rooms*L;
 box(W,.18,total,0,-.09,total/2,wood);
 box(W,.18,total,0,H+.09,total/2,wall);
 box(T,H,total,-W/2,H/2,total/2,wall);
 for(let i=0;i<rooms;i++){
 const z=(i+.5)*L,x=W/2,depth=3.8,side=(L-D)/2;
 box(T,H,side,x,H/2,z-(D+side)/2,wall);
 box(T,H,side,x,H/2,z+(D+side)/2,wall);
 box(T,H-2.2,D,x,2.2+(H-2.2)/2,z,wall);
 box(depth,.18,L,x+depth/2,-.09,z,wood);
 box(depth,.18,L,x+depth/2,H+.09,z,wall);
 box(T,H,L,x+depth,H/2,z,wall);
 box(depth,H,T,x+depth/2,H/2,z-L/2,wall);
 if(i===rooms-1)box(depth,H,T,x+depth/2,H/2,z+L/2,wall);
 const hinge=new THREE.Group();hinge.position.set(x,0,z-D/2);root.add(hinge);
 const leaf=box(.08,2.18,D-.04,0,1.09,(D-.04)/2,wood,false,hinge);
 doors.push({hinge,leaf,angle:0,target:0});
 }
 for(const z of [0,total])box(W,H,T,0,H/2,z,wall);
 // Surface details stay outside the walkable collision envelope.
 const trim=new THREE.MeshStandardMaterial({color:0x403329,roughness:.96});
 const ceiling=agedMaterial(THREE,{seed:seed+19});
 let rng=seed>>>0;const rnd=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 function boards(x,width,z,length){
 for(let xx=x-width/2+.09;xx<x+width/2-.04;xx+=.18){
 let cursor=z-length/2;
 while(cursor<z+length/2-.04){const len=Math.min(.7+rnd()*1.5,z+length/2-cursor);const m=box(.174-rnd()*.009,.022,len-.015,xx,.012+rnd()*.006,cursor+len/2,wood,false);m.rotation.y=(rnd()-.5)*.006;cursor+=len;}
 }}
 boards(0,W,total/2,total);
 for(let i=0;i<rooms;i++){const z=(i+.5)*L;boards(W/2+1.9,3.8,z,L);
 for(const x of [-W/2+.11,W/2+3.8-.11]){
 box(.045,.16,L-.03,x,.08,z,trim,false);box(.065,.075,L-.03,x,H-.04,z,trim,false);
 }
 for(let j=0;j<5;j++){const x=-W/2+.2+rnd()*.45,zz=z+(rnd()-.5)*4;const m=box(.07+rnd()*.15,.015,.06+rnd()*.12,x,.032,zz,ceiling,false);m.rotation.y=rnd()*6.28;}
 const patch=box(.3+rnd()*.6,.018,.4+rnd()*.6,-.55,H-.012,z,ceiling,false);patch.rotation.y=rnd()*6.28;
 }
 root.updateMatrixWorld(true);
 return {root,colliders,doors,spawn:new THREE.Vector3(0,1.65,.8),bounds:{width:W+3.8,length:total},update(dt,canRotate=()=>false){for(const d of doors){const next=THREE.MathUtils.damp(d.angle,d.target,7,dt);if(canRotate(d,next)){d.angle=next;d.hinge.rotation.y=next;}}}};
}
