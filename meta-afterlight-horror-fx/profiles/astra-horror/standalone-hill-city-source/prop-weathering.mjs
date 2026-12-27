// Author-owned material/geometry extension for the existing original transport and station props.
// Keep original window openings, source identity, placement, and full scene motion.
const V=(T,x,y,z)=>new T.Vector3(x,y,z);
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const range=(r,a,b)=>a+(b-a)*r();
function closedPlate(T,w,h,d,seed=1){
 const r=rng(seed),q=[[-w*.48,-h*.50],[-w*.24,-h*.50],[w*.25,-h*.48],[w*.50,-h*.42],[w*.48,h*.46],[w*.22,h*.50],[-w*.24,h*.48],[-w*.50,h*.42]],p=[],uv=[],ix=[],u0=r()*2.7,v0=r()*2.1;
 for(let k=0;k<2;k++)for(let j=0;j<8;j++){let [x,y]=q[j];x+=range(r,-.012,.012)*w;y+=range(r,-.015,.015)*h;let z=k?d/2+range(r,-.23,.23)*d:-d/2;p.push(x,y,z);uv.push(x/w+.5+u0,y/h+.5+v0);}
 // Cap fans are closed triangular surfaces. Pair edges and non planar faceting.
 p.push(0,0,-d/2,0,0,d/2);uv.push(.5+u0,.5+v0,.5+u0,.5+v0);
 for(let j=0;j<8;j++){let a=(j+1)%8;ix.push(16,a,j,17,j+8,a+8,j,a,a+8,j,a+8,j+8);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function addMesh(T,parent,geo,mat,x,y,z,name){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function leafGeometry(T,variant=0){
 // Scalloped, rounded mint-like leaf, centre rib rises above paired lateral veins.
 const p=[0,0,0,0,.47,.095],uv=[.5,0,.5,.47],ix=[];const N=26;
 for(let i=0;i<N;i++){const a=2*Math.PI*i/N;const y=.5-.5*Math.cos(a),base=Math.sin(a)*Math.pow(Math.sin(Math.PI*y),.20),sc=1+.09*Math.sin(11*a+variant*.8)+.035*Math.sin(17*a);
 p.push(.37*base*sc,y,.016+.055*Math.sin(Math.PI*y)-.018*Math.abs(base));uv.push(.5+.48*base,y);}
 for(let i=0;i<N;i++)ix.push(1,2+i,2+(i+1)%N);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
function leafMaterial(T,time,caustic){
 const mat=new T.MeshStandardMaterial({color:0xa9c291,roughness:.78,metalness:0,side:T.DoubleSide,vertexColors:false});
 // Physically-shaped leaf and vein network, subtle underwater movement only on plant tips.
 caustic(mat);const base=mat.onBeforeCompile;
 mat.onBeforeCompile=sh=>{base(sh);sh.uniforms.leafTime=time;sh.vertexShader='varying vec2 leafUV;uniform float leafTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleafUV=uv;float sway=.034*sin(leafTime*.72+position.y*3.4+instanceMatrix[3].x*.7+instanceMatrix[3].z);transformed.z+=sway*uv.y*uv.y;');sh.fragmentShader='varying vec2 leafUV;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float mid=1.-smoothstep(.004,.018,abs(leafUV.x-.5));float ribs=pow(1.-abs(sin((leafUV.y+abs(leafUV.x-.5)*.77)*46.)),12.);
 float speck=fract(sin(dot(floor(leafUV*171.),vec2(127.1,311.7)))*43758.5453);diffuseColor.rgb*=.87+speck*.17;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.24,1.19,.85),clamp((mid*.65+ribs*.23)*(1.-leafUV.y*.5),0.,1.));`)};
 mat.customProgramCacheKey=()=> 'owner-leaf-scallop-v1';
 return mat;
}
function geometryRing(T,r=.845,t=.092,seed=27){
 const seg=180,profile=16,p=[],uv=[],ix=[],ran=rng(seed);const phase=range(ran,0,6.28);
 for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,wear=.006*Math.sin(a*17+phase)+.004*Math.sin(a*39+phase*.7);
 for(let j=0;j<=profile;j++){let b=j/profile*Math.PI*2;let ridge=.0045*Math.sin(b*8+a*3)+.0027*Math.sin(a*57+b*4);let rr=r+(t+ridge)*Math.cos(b)+wear;let z=(t*.52+ridge)*Math.sin(b)+.004*Math.sin(a*11+phase);p.push(rr*Math.cos(a),rr*Math.sin(a),z);uv.push(j/profile,i/seg*3.6);}
 }
 for(let i=0;i<seg;i++)for(let j=0;j<profile;j++){let a=i*(profile+1)+j,b=a+profile+1;ix.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
export function dressTram(T,tram,materials,art,time,caustic,seed=118){
 const ran=rng(seed),body=materials.tram,iron=materials.pipe;
 // Existing main steel faces and roof now wear the owner-matched fine freckled paint.
 for(const o of tram.children){if(!o.isMesh)continue;
  if(o.geometry?.type==='ExtrudeGeometry'){o.material=iron;
    // Unique roof coverage: one broad irregular field over the entire long canopy,
    // instead of repeating the same rust spot every metre.
    const uv=o.geometry.attributes.uv,pp=o.geometry.attributes.position;
    for(let k=0;k<uv.count;k++)uv.setXY(k,(pp.getX(k)+1.4)/2.8*.92+.062,pp.getZ(k)/8.9*.94+.021);
    uv.needsUpdate=true;
  }else if(o.material===art.paint){o.material=body;
  }else if(o.material===art.metal||o.material===art.rail||o.material===art.wood){
    o.material=iron;const uv=o.geometry.attributes.uv,off=ran()*2.47,vy=ran()*1.91;
    if(uv){for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*.85+off,uv.getY(k)*.87+vy);uv.needsUpdate=true;}
  }
 }
 const details=new T.Group();details.name='tram plates rivets and rooted leaf clusters';tram.add(details);
 // Layered, firmly attached repaired steel cladding on lower side, never across glazing.
 let plates=0, rivets=0,leaves=0,stems=0;
 let rivetGeo=new T.IcosahedronGeometry(.020,1), rivetMat=new T.MeshStandardMaterial({color:0x81634c,roughness:.82,metalness:.36});caustic(rivetMat);
 const fasteners=[];
 for(const side of [-1,1])for(let i=0;i<8;i++){
  let z=-3.65+i*1.04,w=range(ran,.60,.88),h=range(ran,.27,.43),y=.56+range(ran,-.06,.05);
  const panel=addMesh(T,details,closedPlate(T,w,h,.012,seed+i*37+side),body,side*1.434,y,z,'worn repair sheet');panel.rotation.y=side*Math.PI/2;plates++;
  for(const xi of [-1,1])for(const yi of [-1,1])fasteners.push([side*1.448,y+yi*h*.35,z-xi*w*.37]);
 }
 const fast=new T.InstancedMesh(rivetGeo,rivetMat,fasteners.length),obj=new T.Object3D();
 for(let i=0;i<fasteners.length;i++){obj.position.set(...fasteners[i]);obj.scale.set(.50,1,1);obj.rotation.set(0,0,0);obj.updateMatrix();fast.setMatrixAt(i,obj.matrix);fast.setColorAt(i,new T.Color().setHSL(.067+ran()*.04,.23+ran()*.17,.35+ran()*.15));}fast.name='attached irregular rivets';fast.castShadow=true;fast.receiveShadow=true;details.add(fast);rivets=fasteners.length;
 // Leaves grow out of the low seam and corners under the windows, not in floating patches.
 const stemMat=new T.MeshStandardMaterial({color:0x3d4a28,roughness:.91});caustic(stemMat);
 const foliage=[];const stemGeoms=[];
 for(const side of [-1,1])for(let c=0;c<5;c++){
  const z0=-3.4+c*1.65+range(ran,-.48,.48),y0=.29+ran()*.20,span=range(ran,.49,1.06),root=V(T,side*1.44,y0,z0);
  for(let branch=0;branch<3+Math.floor(ran()*4);branch++){
   let yy=y0+span*(.33+ran()*.55),z1=z0+range(ran,-.42,.42),x1=side*(1.46+ran()*.05);
   const pts=[root.clone(),V(T,side*1.46,y0+(yy-y0)*.34,z0+(z1-z0)*.35),V(T,x1,yy,z1)];
   const curve=new T.CatmullRomCurve3(pts);
   const g=new T.TubeGeometry(curve,9,.006+ran()*.004,5,false);stemGeoms.push(g);stems++;
   for(let k=0;k<9;k++){
    const t=.14+k*.10,pt=curve.getPoint(t),s=range(ran,.075,.17);
    pt.x=side*(Math.abs(pt.x)+.015+ran()*.024);pt.z+=range(ran,-.10,.10);
    foliage.push({pt,s,face:side*Math.PI/2,rot:range(ran,-1.25,1.25),color:new T.Color().setHSL(.21+ran()*.09,.40+ran()*.27,.21+ran()*.18)});
   }
  }
 }
 // Front corner crevices: leaves emerge from the seam of the lower body.
 // Lenses at x=±.86/y=.68 and glazing above y=1.24 remain unobstructed.
 for(const end of [-1,1])for(const side of [-1,1]){
  const root=V(T,side*1.21,.29,end*4.405);
  for(let branch=0;branch<4;branch++){const xx=side*(1.13+ran()*.14),yy=.30+ran()*.52,zz=end*(4.42+ran()*.035);
   const path=new T.CatmullRomCurve3([root.clone(),V(T,side*1.19,.31+(yy-.31)*.4,end*4.43),V(T,xx,yy,zz)]);
   stemGeoms.push(new T.TubeGeometry(path,8,.006,5,false));stems++;
   for(let k=0;k<7;k++){const pt=path.getPoint(.16+k*.13);pt.x+=range(ran,-.05,.04);pt.z+=end*.015;foliage.push({pt,s:range(ran,.065,.13),face:end===1?0:Math.PI,rot:range(ran,-1.1,1.1),color:new T.Color().setHSL(.23+ran()*.08,.45+ran()*.20,.23+ran()*.15)});}
  }
 }
 // All stems share one combined buffer, each original geometry preserved.
 const merge=(gs)=>{const ps=[],ns=[],uv=[],ix=[];let off=0;for(const g of gs){ps.push(...g.attributes.position.array);ns.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const x of g.index.array)ix.push(x+off);off+=g.attributes.position.count;g.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g};
 const stem=addMesh(T,details,merge(stemGeoms),stemMat,0,0,0,'rooted vine stems');stem.userData.flexible=true;
 const leaf=leafGeometry(T,1),lm=leafMaterial(T,time,caustic),inst=new T.InstancedMesh(leaf,lm,foliage.length);inst.name='individual scalloped leaves and living veins';inst.castShadow=true;inst.receiveShadow=true;
 for(let i=0;i<foliage.length;i++){let a=foliage[i];obj.position.copy(a.pt);obj.rotation.set(range(ran,-.28,.28),a.face,a.rot);obj.scale.setScalar(a.s);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,a.color);}inst.instanceMatrix.needsUpdate=true;inst.userData.flexible=true;details.add(inst);leaves=foliage.length;
 return {plates,rivets,stems,leaves,leafMesh:inst,leafTriangles:leaf.index.count/3};
}
export function dressClock(T,q,wood,art,seed=275){
 let count=0;for(const o of q.children){if(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&o.material===art.metal){o.material=wood;count++;}}
 // Replace thick historic brass surround with original split-fibre timber ring. Keep dial and hands.
 const old=q.children.find(o=>o.isMesh&&o.geometry?.type==='TorusGeometry'&&o.material===art.brass);
 if(old){old.removeFromParent();old.geometry.dispose();}
 const frame=addMesh(T,q,geometryRing(T,.845,.088,seed),wood,0,0,.19,'sculpted irregular wooden clock frame');
 const band=addMesh(T,q,new T.TorusGeometry(.755,.015,8,100),art.brass,0,0,.203,'thin original metal dial bead');
 // Segmented surface scars in actual wood lip, no damage to clock face.
 const r=rng(seed+931),phase=rng(seed)()*Math.PI*2;let scars=0;
 // Slender raised and split timber lamellae follow the worn outer rim, all attached.
 // Local direction, length, thickness and offset differ rather than a perfect ring.
 for(let i=0;i<25;i++){
   const a=range(r,0,Math.PI*2),len=range(r,.048,.20),rad=range(r,.861,.912),p=[],uv=[],ix=[],n=7;
   for(let k=0;k<=n;k++){const t=k/n,b=a+len*t,th=Math.sin(Math.PI*t)*range(r,.0015,.0045),w=Math.sin(Math.PI*t)*range(r,.006,.012)+.001;
    for(const [dr,dz] of [[-w,0],[w,0],[0,th]]){let wear=.006*Math.sin(b*17+phase)+.004*Math.sin(b*39+phase*.7),a0=Math.acos(Math.max(-.98,Math.min(.98,(rad+dr-.845-wear)/.088)));for(let it=0;it<3;it++){let ridge=.0045*Math.sin(a0*8+b*3)+.0027*Math.sin(b*57+a0*4);a0=Math.acos(Math.max(-.98,Math.min(.98,(rad+dr-.845-wear)/(.088+ridge))));}let ridge=.0045*Math.sin(a0*8+b*3)+.0027*Math.sin(b*57+a0*4),z=.19+(.088*.52+ridge)*Math.sin(a0)+.004*Math.sin(b*11+phase)-.002; p.push((rad+dr)*Math.cos(b),(rad+dr)*Math.sin(b),z+dz);uv.push(.37+dr*18,t*.38+i*.131);}
   }
   for(let k=0;k<n;k++)for(let j=0;j<3;j++){let x=k*3+j,y=k*3+(j+1)%3;ix.push(x,y,y+3,x,y+3,x+3);}ix.push(0,2,1,n*3,n*3+1,n*3+2);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();addMesh(T,q,g,wood,0,0,0,'attached split wood grain rib');scars++;
 }
 return {woodHousing:count,frameVertices:frame.geometry.attributes.position.count,frameTriangles:frame.geometry.index.count/3,bead:1,splitRibs:scars};
}
export function dressKiosk(T,q,wood,art,seed=353){
 const panels=q.children.filter(o=>o.isMesh&&o.material===art.wood&&o.geometry?.type==='BoxGeometry'&&Math.abs(o.position.y-.55)<.01);
 let boards=0;
 for(let j=0;j<panels.length;j++){
  const wall=panels[j];wall.material=wood;
  // Subtle irregular closed boards sit flush on original lower panel outside; upper glass stays open.
  for(let i=0;i<5;i++){const w=.164,h=1.06;const b=addMesh(T,wall,closedPlate(T,w,h,.016,seed+j*71+i*11),wood,-.34+i*.17,0,.080,'chipped vertical wood plank');boards++;}
 }
 for(const o of q.children){if(o.isMesh&&o.material===art.wood)o.material=wood;}
 return {basePanels:panels.length,individualBoards:boards};
}
