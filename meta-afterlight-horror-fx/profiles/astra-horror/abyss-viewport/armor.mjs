import{generateScutes}from'./generate_scute.mjs';
import{generateMaterial}from'./replay-q16.mjs';
import recipes from'./recipes.json';
const rand=seed=>()=>{seed|=0;seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const native=v=>[v.x,-v.z,v.y];
const lerp=(a,b,t)=>a+(b-a)*t;
let cached;
function material(T){
 if(cached)return cached;
 const m=generateMaterial(2,recipes,new Uint8Array()),mk=(data,srgb)=>{const t=new T.DataTexture(data,m.size,m.size,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
 const albedo=mk(m.albedo,true),normal=mk(m.normal,false),rough=mk(m.rough,false);
 const glow=new Uint8Array(m.rough.length);for(let i=0;i<glow.length;i+=4){const x=(i/4)%m.size,y=Math.floor(i/4/m.size),n=m.rough[i+1]/255,z=Math.max(0,(n-.635)*5.1)*Math.max(0,Math.sin(x*.038+Math.sin(y*.016)*3)*Math.cos(y*.031+x*.014)-.05);glow[i]=Math.round(7*z);glow[i+1]=Math.round(118*z);glow[i+2]=Math.round(157*z);glow[i+3]=255}const emission=mk(glow,true);cached=new T.MeshPhysicalMaterial({name:'Abyss chitin / source W8 PBR',map:albedo,normalMap:normal,roughnessMap:rough,emissive:0x78e9ff,emissiveMap:emission,emissiveIntensity:.8,vertexColors:true,color:0xffffff,roughness:.76,metalness:.18,clearcoat:.23,clearcoatRoughness:.34,normalScale:new T.Vector2(1.15,1.15),side:T.DoubleSide});
 return cached;
}
function build(T,records,name,m){
 records.forEach((r,i)=>r.start=44*i);
 const g=generateScutes({sourceVertices:records.length*44,profile:[0,0,0,0],scale:1,records}),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(g.pos,3));geometry.setAttribute('normal',new T.BufferAttribute(g.normals,3));geometry.setAttribute('color',new T.BufferAttribute(g.color,3));
 const uv=g.uv;for(let i=0;i<uv.length;i++)uv[i]*=4.5;geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 const idx=[];const tri=(a,b,c)=>idx.push(a,b,c);
 const rim=[0,7,14,21,28,35,42,41,34,27,20,13,6,5,4,3,2,1];
 for(let r=0;r<records.length;r++){const o=r*44;for(let i=0;i<5;i++)for(let j=0;j<6;j++){const a=o+i*7+j,b=a+7;tri(a,b,b+1);tri(a,b+1,a+1)}
  for(let j=0;j<6;j++)tri(o+35+j,o+42,o+36+j);for(let j=0;j<rim.length;j++)tri(o+rim[j],o+43,o+rim[(j+1)%rim.length]);
 }
 geometry.setIndex(idx);geometry.computeBoundingBox();geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,m);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.scutes=records.length;mesh.userData.source='Tailfin MIT form.scute via W10';return mesh;
}
function rec(p,back,out,half,tint,chip,tall){return {p:native(p),back:native(back),out:native(out),half,tint,chip,tall}}
export function attachAbyssArmor(T,source,{seed=22,profile='basalt',density=1}={}){
 if(source.root.userData.abyssArmor)throw Error('duplicate armor');
 const root=source.root,core=root.children.find(x=>x.isMesh&&x.geometry?.type==='SphereGeometry'),branches=root.children.filter(x=>x.name==='crown membrane branch');
 if(!core||branches.length!==10)throw Error('source crown topology mismatch');
 const r=rand(seed),m=material(T),records=[];const V=(x,y,z)=>new T.Vector3(x,y,z);
 // Actual donor core is a native sphere; attach children to preserve its animated nonuniform scale.
 const rad=core.geometry.parameters.radius,rows=Math.round(15*density);
 const tint=()=>{const k=r();const colors=profile==='pearlescent'?[[.29,.48,.51],[.36,.30,.19],[.08,.29,.38]]:profile==='copper'?[[.28,.14,.065],[.14,.21,.17],[.34,.25,.08]]:[[.035,.12,.16],[.075,.19,.19],[.19,.13,.065]];return colors[Math.floor(k*colors.length)].map(v=>v*(.66+r()*.60))};
 for(let j=0;j<rows;j++){const th=.095+(j+.35)/rows*(Math.PI-.19),n=Math.max(5,Math.round(38*Math.sin(th)*density));for(let i=0;i<n;i++){
  const a=(i+(j%2)*.5)*Math.PI*2/n+(r()-.5)*.025,tt=th+(r()-.5)*.022,out=V(Math.sin(tt)*Math.cos(a),Math.cos(tt),Math.sin(tt)*Math.sin(a)),direction=V(Math.cos(tt)*Math.cos(a),-Math.sin(tt),Math.cos(tt)*Math.sin(a)).normalize();
  const stride=rad*Math.PI/rows*1.18,half=rad*Math.PI*Math.sin(th)/n*(.91+r()*.21);
  records.push(rec(out.clone().multiplyScalar(rad+.006),direction.multiplyScalar(stride*(.82+r()*.35)),out,half,tint(),(r()-.5)*.12,.13+r()*.26));
 }}
 core.add(build(T,records,'procedural overlapping crown carapace',m));let total=records.length,details=[{part:'core',scutes:records.length}];
 for(let bi=0;bi<branches.length;bi++){
  const b=branches[bi],tube=b.children.find(x=>x.isMesh&&x.geometry?.type==='TubeGeometry'),path=tube?.geometry?.parameters?.path;
  if(!path)throw Error('missing native source branch curve');
  const len=path.getLength(),n=Math.max(12,Math.round(len/.095*density)),arr=[];
  for(let i=0;i<n;i++){let t=.03+i/(n-1)*.90,center=path.getPointAt(t),tangent=path.getTangentAt(t).normalize(),basis=V(0,1,0);if(Math.abs(basis.dot(tangent))>.94)basis.set(1,0,0);basis.addScaledVector(tangent,-basis.dot(tangent)).normalize();const other=tangent.clone().cross(basis).normalize();
   const rr=lerp(.117,.036,Math.pow(t,1.1)),around=i<Math.round(n*.62)?5:4;
   for(let k=0;k<around;k++){let a=k*Math.PI*2/around+(i%2)*Math.PI/around+(r()-.5)*.15;const out=basis.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a)),p=center.clone().addScaledVector(out,rr*.80),half=rr*Math.PI/around*(.91+r()*.10);
    arr.push(rec(p,tangent.clone().multiplyScalar(len/n*(1.17+r()*.13)),out,half,tint(),(r()-.5)*.15,.16+r()*.53));
   }
  }
  b.add(build(T,arr,'original armored branch '+bi,m));total+=arr.length;details.push({part:'branch-'+bi,scutes:arr.length});
 }
 root.userData.abyssArmor={seed,profile,total,details,materials:1,generatedVertices:total*44,generatedTriangles:total*84,sourceMotion:'unchanged existing crown creature update() and transforms'};
 return root.userData.abyssArmor;
}
