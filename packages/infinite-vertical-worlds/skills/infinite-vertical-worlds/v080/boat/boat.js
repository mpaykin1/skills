// Owner geometry port from ETALON/boat/RealASCII3d.html, blob 88249ee6a83457f6ef5c090d1c5dafd82716fb1d.
// B1: model only. Physics and route remain the host's responsibility.
// +X is bow, +Y up; Three.js yaw = -atan2(world tangent Z, X).
export function createBoat(THREE) {
  const root=new THREE.Group(), rocking=new THREE.Group();
  root.name='IVW owner boat'; rocking.name='Boat waterline motion'; root.add(rocking);
  const palette={boat:0x78472e,wood:0x694329,shadow:0x272c32,sail:0xa82e2b,sailDark:0x68212e,hero:0x264b83,skin:0xc88c54};
  const boatMesh=[], sailMesh=[], heroMesh=[]; let mesh=boatMesh;
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
  function tri(a,b,d,m){mesh.push({v:[a,b,d],m});}
  function quad(a,b,d,e,m){tri(a,b,d,m);tri(a,d,e,m);}
  // Exact source tessellation helpers and boat/sail/sailor geometry, no source rasterizer.
function box(x,y,z,w,h,d,m){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],e=[x-w/2,y,z+d/2],f=[x+w/2,y,z+d/2],up=v=>add(v,[0,h,0]);quad(a,up(a),up(b),b,m);quad(e,f,up(f),up(e),m);quad(a,e,up(e),up(a),m);quad(b,up(b),up(f),f,m);quad(up(a),up(e),up(f),up(b),m);quad(a,b,f,e,m)}
function rings(sections,m){let n=sections[0].length;for(let j=0;j<sections.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;quad(sections[j][i],sections[j+1][i],sections[j+1][k],sections[j][k],m)}for(let i=1;i<n-1;i++){tri(sections[0][0],sections[0][i],sections[0][i+1],m);let s=sections.at(-1);tri(s[0],s[i+1],s[i],m)}}
function ell(x,y,z,rx,ry,rz,m,n=9){let ss=[];for(let j=0;j<=6;j++){let a=-Math.PI/2+j*Math.PI/6;ss.push(Array.from({length:n},(_,i)=>{let b=i*2*Math.PI/n;return [x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.sin(a),z+rz*Math.cos(a)*Math.sin(b)]}))}rings(ss,m)}
function limb(a,b,r1,r2,m){let d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u);rings([a,b].map((p,j)=>Array.from({length:7},(_,i)=>add(p,add(mul(u,Math.cos(i*2*Math.PI/7)*(j?r2:r1)),mul(v,Math.sin(i*2*Math.PI/7)*(j?r2:r1)))))),m)}

mesh=boatMesh;const N=24;function hullRing(y,s){return Array.from({length:N},(_,i)=>{let a=i*2*Math.PI/N,xx=Math.cos(a)*2.1*s;return [xx,y+.14*Math.pow(Math.abs(Math.cos(a)),4),Math.sin(a)*.86*s*(.94-.14*Math.cos(a))]})}let keel=hullRing(-.26,.49),belly=hullRing(-.03,.82),rim=hullRing(.43,1),inner=hullRing(.43,.89),floor=hullRing(.04,.66);for(let i=0;i<N;i++){let j=(i+1)%N;quad(keel[i],belly[i],belly[j],keel[j],'boat');quad(belly[i],rim[i],rim[j],belly[j],'boat');quad(rim[i],inner[i],inner[j],rim[j],'wood');quad(inner[i],floor[i],floor[j],inner[j],'wood');tri([0,.04,0],floor[i],floor[j],'shadow');tri([0,-.28,0],keel[j],keel[i],'boat');limb(rim[i],rim[j],.045,.045,'wood')}for(let x of [-1.03,.25,1.12])box(x,.18,0,.27,.1,1.19-Math.abs(x)*.24,'wood');limb([.18,.15,0],[.18,3.13,0],.055,.04,'wood');limb([.18,.72,0],[1.65,.72,0],.036,.03,'wood');
mesh=sailMesh;let sail=(u,v,side)=>[.19+1.53*u*(1-v),.76+2.28*v,side*.018+.20*Math.sin(Math.PI*u)*Math.sin(Math.PI*(.15+.85*v))];for(let j=0;j<12;j++)for(let i=0;i<9;i++){let u=i/9,v=j/12,U=(i+1)/9,V=(j+1)/12;for(let side of [-1,1])quad(sail(u,v,side),sail(U,v,side),sail(U,V,side),sail(u,V,side),i<2?'sailDark':'sail');}for(let j=0;j<12;j++)for(let u of [0,1])quad(sail(u,j/12,-1),sail(u,j/12,1),sail(u,(j+1)/12,1),sail(u,(j+1)/12,-1),'sailDark');
// Seated blue-clad sailor with anatomical joints, not a billboard.
mesh=heroMesh;ell(-1.0,.53,0,.20,.31,.17,'hero');ell(-.99,.92,0,.143,.18,.135,'skin');ell(-1.0,1.035,0,.157,.085,.15,'shadow');for(let s of [-1,1]){limb([-1,.44,s*.11],[-.67,.35,s*.15],.105,.075,'hero');limb([-.67,.35,s*.15],[-.61,.12,s*.17],.074,.055,'hero');ell(-.55,.13,s*.17,.13,.06,.085,'shadow');limb([-1,.70,s*.15],[-.78,.49,s*.23],.073,.056,'hero');limb([-.78,.49,s*.23],[-.55,.47,s*.15],.056,.047,'skin');}
  const animated=[],geometries=[],materials=[];
  function build(triangles,part,category) {
    const batches=new Map();
    for(const {v,m} of triangles) {
      if(!batches.has(m)) batches.set(m,[]);
      for(const p of v) batches.get(m).push(...p);
    }
    for(const [key,values] of batches) {
      const geometry=new THREE.BufferGeometry();
      const positions=new Float32Array(values), original=positions.slice();
      const attr=new THREE.BufferAttribute(positions,3);
      if(part!=='hull') attr.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position',attr);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      // The original sail/sailor excursions are < 0.08 world units.
      if(part!=='hull') geometry.boundingSphere.radius+=0.12;
      const material=new THREE.MeshStandardMaterial({color:palette[key],roughness:0.86,metalness:0,side:THREE.DoubleSide});
      material.userData.asciiMaterial=category;
      const object=new THREE.Mesh(geometry,material);
      object.name=part+'/'+key; object.userData.asciiMaterial=category;
      rocking.add(object); geometries.push(geometry); materials.push(material);
      if(part!=='hull') animated.push({geometry,attr,original,part});
    }
  }
  build(boatMesh,'hull','stone');
  build(sailMesh,'sail','default');
  build(heroMesh,'sailor','skin');
  let elapsed=0, disposed=false;
  function update(deltaSeconds) {
    if(disposed || !Number.isFinite(deltaSeconds) || deltaSeconds<=0) return;
    elapsed+=Math.min(deltaSeconds,0.08);
    rocking.position.y=.035*Math.sin(elapsed*2);
    rocking.rotation.x=.065*Math.sin(elapsed*1.8);
    for(const {geometry,attr,original,part} of animated) {
      const p=attr.array;
      if(part==='sail') {
        for(let i=0;i<p.length;i+=3) {
          const x=original[i], y=original[i+1];
          p[i+2]=original[i+2]+.045*Math.sin(elapsed*2.6+y*2+x)*Math.max(0,x-.19);
        }
      } else {
        for(let i=0;i<p.length;i+=3) p[i]=original[i]+.013*Math.sin(elapsed*1.6)*Math.max(0,original[i+1]-.45);
      }
      attr.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  }
  function setHeading(tangentX,tangentZ) {
    if(Number.isFinite(tangentX)&&Number.isFinite(tangentZ)&&Math.hypot(tangentX,tangentZ)>1e-8) root.rotation.y=-Math.atan2(tangentZ,tangentX);
  }
  function dispose() {
    if(disposed)return; disposed=true;root.removeFromParent();
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
  }
  return {root,rocking,update,setHeading,dispose};
}
