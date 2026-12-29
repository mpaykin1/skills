// Deterministic world-space atmosphere; immutable source triangles, no water shader change.
export function createRoofRain(T,root,scene,{water,lights,seed=93023,count=750}){
let s=seed>>>0;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296},mod=(t,n)=>((t%n)+n)%n,cell=0.55,level=water.position.y,roofPattern=/riveted steel roof truss|arcade pier|open stone arcade bay|cast iron canopy column/,domain={minX:-11,maxX:10,minZ:-29,maxZ:12};
const winds=[[-.12,.055],[-.075,.025],[-.15,.035]],tri=[],glassEdges=[],objects=[];
root.updateMatrixWorld(true);
const a=new T.Vector3(),b=a.clone(),c=a.clone(),box=new T.Box3();
root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.flexible||!o.geometry?.attributes.position)return;let ancestor=o,roof=false,visible=true,exclude=false;while(ancestor&&ancestor!==root){roof ||=roofPattern.test(ancestor.name);visible &&=ancestor.visible;exclude ||= /rooted hanging ivy|Hanging|terraced city house|hilltop civic dome|hillside terrace|cypress silhouette/.test(ancestor.name);ancestor=ancestor.parent}if(!visible||exclude)return;const mats=Array.isArray(o.material)?o.material:[o.material],glass=/^(broken triangular glazing|surviving roof glass)$/.test(o.name);if(!glass&&mats.every(m=>m?.transparent))return;
box.setFromObject(o);if(box.max.y<level||box.max.x<domain.minX-4||box.min.x>domain.maxX+4||box.max.z<domain.minZ-4||box.min.z>domain.maxZ+4)return;
const g=o.geometry,p=g.attributes.position,idx=g.index?.array,n=idx?.length??p.count,object=objects.length;objects.push({name:o.name,roof,glass,triangles:0});
let edges=glass?new Map():null;
for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,idx?idx[i]:i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,idx?idx[i+1]:i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,idx?idx[i+2]:i+2).applyMatrix4(o.matrixWorld);if(Math.max(a.y,b.y,c.y)<level)continue;const q=[...a.toArray(),...b.toArray(),...c.toArray(),object];tri.push(q);objects[object].triangles++;
 if(edges){for(let [v,w]of[[a,b],[b,c],[c,a]]){const k=[v.toArray().map(z=>z.toFixed(5)).join(','),w.toArray().map(z=>z.toFixed(5)).join(',')].sort().join('|');if(edges.has(k))edges.delete(k);else edges.set(k,[v.toArray(),w.toArray(),object,[(a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3]]);}}
}if(edges)glassEdges.push(...edges.values());
});
function index(sx,sz){let grid=new Map();const key=(x,z)=>x+','+z;for(let i=0;i<tri.length;i++){let q=tri[i],xs=[q[0]-sx*q[1],q[3]-sx*q[4],q[6]-sx*q[7]],zs=[q[2]-sz*q[1],q[5]-sz*q[4],q[8]-sz*q[7]];let xmin=Math.floor(Math.min(...xs)/cell),xmax=Math.floor(Math.max(...xs)/cell),zmin=Math.floor(Math.min(...zs)/cell),zmax=Math.floor(Math.max(...zs)/cell);for(let x=xmin;x<=xmax;x++)for(let z=zmin;z<=zmax;z++){let k=key(x,z),r=grid.get(k);if(!r)grid.set(k,r=[]);r.push(i)}}
return {sx,sz,grid,cast(x,z,top=16,bottom=level,skip=-1){let hits=grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))||[],best=bottom,id=-1;for(let i of hits){if(i===skip)continue;let q=tri[i],ax=q[0]-sx*q[1],az=q[2]-sz*q[1],bx=q[3]-sx*q[4]-ax,bz=q[5]-sz*q[4]-az,cx=q[6]-sx*q[7]-ax,cz=q[8]-sz*q[7]-az,det=bx*cz-bz*cx;if(Math.abs(det)<1e-10)continue;let dx=x-ax,dz=z-az,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;if(u< -1e-7||v< -1e-7||u+v>1+1e-7)continue;let y=q[1]+u*(q[4]-q[1])+v*(q[7]-q[1]);if(y<top-1e-5&&y>best){best=y;id=i}}return {y:best,id,object:id<0?-1:tri[id][9],roof:id>=0&&objects[tri[id][9]].roof};}}
}
const indexes=winds.map(([x,z])=>index(x,z)),dripIndex=index(-.018,.008),drops=[],drips=[],height=15.4;
for(let i=0;i<count;i++){let x=domain.minX+random()*(domain.maxX-domain.minX),z=domain.minZ+random()*(domain.maxZ-domain.minZ),j=i%winds.length,ix=indexes[j],h=ix.cast(x,z,height),speed=6.7+4.2*random(),len=.20+.52*random(),phase=random()*2,cycle=(height-h.y)/speed+.19+random()*.35;drops.push({x,z,j,top:height,stop:h.y,id:h.id,object:h.object,roof:h.roof,speed,len,phase,cycle});}
// Boundary only: actual surviving pane edges. Lowest edge midpoint is attached to actual glass triangle;
// route starts just below edge and is cut by next actual surface, including lower canopy steel.
for(let edge of glassEdges){
 let [a,b,obj,centroid]=edge,dy=Math.abs(a[1]-b[1]);if(dy>.45)continue;
 let k=.22+random()*.56,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k;if(y>centroid[1]+.015)continue;
 // Two millimetres inward from an actual exposed pane boundary guarantees a true triangle sample.
 const inset=Math.min(.03,.003/Math.max(.003,Math.hypot(x-centroid[0],y-centroid[1],z-centroid[2])));
 x+=(centroid[0]-x)*inset;y+=(centroid[1]-y)*inset;z+=(centroid[2]-z)*inset;
 let sx=dripIndex.sx,sz=dripIndex.sz,xx=x-sx*y,zz=z-sz*y;
 let h=dripIndex.cast(xx,zz,y+.32,y-.08);if(h.id<0||!h.roof)continue;
 // Runoff may be caught by a real glazing bead or lower steel chord. Cascade through actual
 // contacts for up to 0.90m below the pane; emit from the last real roof contact, not inside steel.
 let source=h,contacts=[h.id],end=y-.90;
 for(let j=0;j<32;j++){let q=dripIndex.cast(xx,zz,source.y-.0002,end);if(q.id<0||!q.roof)break;source=q;contacts.push(q.id);}
 let top=source.y-.002,h2=dripIndex.cast(xx,zz,top);if(top-h2.y<.35)continue;
 let speed=5.6+random()*2.3,cycle=(top-h2.y)/speed+.65+random()*1.1;
 drips.push({x:xx,z:zz,j:3,top,stop:h2.y,id:h2.id,object:h2.object,roof:h2.roof,speed,len:.10+random()*.24,phase:random()*2,cycle,anchor:[xx+sx*source.y,source.y,zz+sz*source.y],panePoint:[x,y,z],edge,upper:source.id,runoffContacts:contacts});
}
indexes.push(dripIndex);
// Independent Three.Ray narrowphase on full source triangles, without spatial grid lookup.
const rayOrigin=new T.Vector3(),rayDirection=new T.Vector3(),result=new T.Vector3(),ray=new T.Ray(rayOrigin,rayDirection);
let narrowAudit={checks:0,mismatches:0,maxError:0,open:0,roof:0,other:0};
for(let d of [...drops.filter((_,i)=>i%11===0),...drips]){
 const ix=indexes[d.j];rayOrigin.set(d.x+ix.sx*d.top,d.top,d.z+ix.sz*d.top);rayDirection.set(-ix.sx,-1,-ix.sz).normalize();let closest=level,id=-1;
 for(let k=0;k<tri.length;k++){let q=tri[k];if(Math.max(q[1],q[4],q[7])<=closest)continue;
 let lowX=Math.min(q[0]-ix.sx*q[1],q[3]-ix.sx*q[4],q[6]-ix.sx*q[7]),hiX=Math.max(q[0]-ix.sx*q[1],q[3]-ix.sx*q[4],q[6]-ix.sx*q[7]);if(d.x<lowX-1e-6||d.x>hiX+1e-6)continue;
 let lowZ=Math.min(q[2]-ix.sz*q[1],q[5]-ix.sz*q[4],q[8]-ix.sz*q[7]),hiZ=Math.max(q[2]-ix.sz*q[1],q[5]-ix.sz*q[4],q[8]-ix.sz*q[7]);if(d.z<lowZ-1e-6||d.z>hiZ+1e-6)continue;
 a.set(...q.slice(0,3));b.set(...q.slice(3,6));c.set(...q.slice(6,9));let h=ray.intersectTriangle(a,b,c,false,result);if(h&&h.y<d.top-1e-5&&h.y>closest){closest=h.y;id=k;}}
 const err=Math.abs(closest-d.stop);narrowAudit.checks++;narrowAudit.maxError=Math.max(err,narrowAudit.maxError);if(err>1e-5)narrowAudit.mismatches++;if(id<0)narrowAudit.open++;else if(objects[tri[id][9]].roof)narrowAudit.roof++;else narrowAudit.other++;
}
if(narrowAudit.mismatches)throw Error('rain independent source ray audit failed');
const blocked=drops.filter(d=>d.roof),open=drops.filter(d=>d.id<0),solid=drops.filter(d=>d.id>=0&&!d.roof);
const underRoof=drops.filter(d=>{const ix=indexes[d.j],x=d.x+ix.sx*8.4,z=d.z+ix.sz*8.4;return x>-4.82&&x<7.06&&z>-12.3&&z<5.98}),glassIntercept=drops.filter(d=>d.id>=0&&objects[tri[d.id][9]].glass);
for(const d of [...drops,...drips]){const q=d.id<0?null:tri[d.id],ix=indexes[d.j];let normal=[0,1,0];if(q){a.set(q[3]-q[0],q[4]-q[1],q[5]-q[2]);b.set(q[6]-q[0],q[7]-q[1],q[8]-q[2]);a.cross(b).normalize();if(a.y<0)a.negate();normal=a.toArray();}d.contact={point:[d.x+ix.sx*d.stop,d.stop,d.z+ix.sz*d.stop],normal};}
const receipt={seed,count:drops.length,triangles:tri.length,roofTriangles:tri.filter(q=>objects[q[9]].roof).length,glassTriangles:tri.filter(q=>objects[q[9]].glass).length,objects:objects.length,wind:winds,gridCells:indexes.map(x=>x.grid.size),gridRefs:indexes.map(x=>[...x.grid.values()].reduce((a,b)=>a+b.length,0)),blocked:blocked.length,glassIntercept:glassIntercept.length,canopyFootprint:{paths:underRoof.length,sheltered:underRoof.filter(d=>d.roof).length,throughToWater:underRoof.filter(d=>d.id<0).length,throughToOtherSolid:underRoof.filter(d=>d.id>=0&&!d.roof).length},openWater:open.length,otherSolid:solid.length,glassEdges:glassEdges.length,drips:drips.length,dripRoofStops:drips.filter(d=>d.roof).length,dripWaterStops:drips.filter(d=>d.id<0).length,narrowAudit,anchors:drips.map(d=>({anchor:d.anchor,panePoint:d.panePoint,top:d.top,stop:d.stop,edge:d.edge,triangle:tri[d.upper],runoffContacts:d.runoffContacts.map(i=>tri[i])})),samples:drops.filter((_,i)=>i%37===0).map(d=>({...d,triangle:d.id<0?null:tri[d.id]}))};
// The transient acceleration structures are disposed before the live renderer loop.
// Keep only records for fixed trajectories and the audit samples, no retained triangle/index copies.
for(let ix of indexes){ix.grid.clear();delete ix.cast;delete ix.grid;}tri.length=0;objects.length=0;glassEdges.length=0;
const particles=[...drops,...drips],positions=new Float32Array(particles.length*12),colors=new Float32Array(particles.length*12),alpha=new Float32Array(particles.length*4),g=new T.BufferGeometry(),attr=(name,array,n)=>{const a=new T.BufferAttribute(array,n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a},pa=attr('position',positions,3),ca=attr('color',colors,3),aa=attr('opacity',alpha,1);
const mat=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,uniforms:{fogColor:{value:scene.fog.color},fogDensity:{value:scene.fog.density}},vertexShader:'attribute float opacity; varying vec4 vRain; varying float fogDepth; void main(){vec4 p=modelViewMatrix*vec4(position,1.);vRain=vec4(color,opacity);fogDepth=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 fogColor; uniform float fogDensity; varying vec4 vRain; varying float fogDepth;void main(){float f=exp(-fogDensity*fogDensity*fogDepth*fogDepth);gl_FragColor=vec4(mix(fogColor,vRain.rgb,f),vRain.a*f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const rain=new T.LineSegments(g,mat);rain.name='actual triangle-clipped rain and roof edge drips';rain.frustumCulled=false;scene.add(rain);
const localColor=new T.Color(),cold=new T.Color(0x9eb8ca),base=new T.Color(0x5d7180),lampColor=new T.Color(0xffa456);
let on=true,last=0,active=0,dripActive=0,negative=false,frames=0,leakage=0,contactsActive=0;
const lightSnapshots=lights.map(light=>({light,pos:new T.Vector3(),direction:new T.Vector3()}));
function update(t){last=t;active=0;dripActive=0;leakage=0;contactsActive=0;
 for(let d of lightSnapshots){d.light.getWorldPosition(d.pos);if(d.light.isSpotLight){d.light.target.getWorldPosition(d.direction);d.direction.sub(d.pos).normalize();}d.cos=Math.cos(d.light.angle||0);d.inv=1/Math.max(.001,1-d.cos);}
 for(let i=0;i<particles.length;i++){let q=particles[i],ix=indexes[q.j],phase=mod(t+q.phase,q.cycle),head=q.top-q.speed*phase,tail=Math.min(q.top,head+q.len),stop=negative?level:q.stop;let vis=on&&tail>stop+.001,lo=Math.max(stop+.001,head),hi=Math.max(lo,tail),x=q.x+ix.sx*lo,z=q.z+ix.sz*lo;
 if(!vis){lo=hi=q.top;x=q.x+ix.sx*lo;z=q.z+ix.sz*lo;}const k=6*i;positions[k]=x;positions[k+1]=lo;positions[k+2]=z;positions[k+3]=q.x+ix.sx*hi;positions[k+4]=hi;positions[k+5]=q.z+ix.sz*hi;
 let intensity=.065,illum=0;localColor.copy(base);let y=(lo+hi)*.5;for(let d of lightSnapshots){let light=d.light;if(!light.visible)continue;let dx=x-d.pos.x,dy=y-d.pos.y,dz=z-d.pos.z,dist=Math.hypot(dx,dy,dz),v=0;if(light.isSpotLight){let cosine=(dx*d.direction.x+dy*d.direction.y+dz*d.direction.z)/Math.max(.001,dist);v=Math.max(0,(cosine-d.cos)*d.inv)*Math.max(0,1-dist/light.distance);}else{v=Math.max(0,1-dist/Math.max(2,light.distance));}if(v>0){illum=Math.max(illum,v);localColor.lerp(light.isPointLight?lampColor:cold,Math.min(.85,v*1.4));}}
 intensity+=illum*.29;if(q.j===3)intensity*=1.32;let fade=Math.min(1,(hi-lo)/.09);alpha[2*i]=vis?intensity*fade*.8:0;alpha[2*i+1]=vis?intensity*fade*.2:0;colors[k]=colors[k+3]=localColor.r;colors[k+1]=colors[k+4]=localColor.g;colors[k+2]=colors[k+5]=localColor.b;
 if(vis){active++;if(q.j===3)dripActive++;if(lo<q.stop-.0001)leakage++;}
 // Short contact-driven wet micro glint / rising droplet, never a random fictitious splash.
 // Exact contact point on static triangle; water uses actual mesh base + safe 15mm wave clearance.
 let age=phase-(q.top-q.stop)/q.speed,ca=on&&!negative&&age>=0&&age<.115,kk=6*(particles.length+i),jj=2*(particles.length+i),cp=q.contact.point,n=q.contact.normal,rad=.012+age*.18,dy=q.id<0?.015:.005;
 const cx=cp[0]+n[0]*dy,cy=cp[1]+n[1]*dy,cz=cp[2]+n[2]*dy,sign=i%2?1:-1;
 positions[kk]=cx;positions[kk+1]=cy;positions[kk+2]=cz;positions[kk+3]=cx+sign*rad*.36;positions[kk+4]=cy+rad*.40;positions[kk+5]=cz-sign*rad*.22;
 colors[kk]=colors[kk+3]=localColor.r;colors[kk+1]=colors[kk+4]=localColor.g;colors[kk+2]=colors[kk+5]=localColor.b;
 alpha[jj]=ca?intensity*.65*(1-age/.115):0;alpha[jj+1]=ca?intensity*.32*(1-age/.115):0;if(ca)contactsActive++;
 }
 pa.needsUpdate=ca.needsUpdate=aa.needsUpdate=true;frames++;}
function probe(){return{...receipt,active,dripActive,contactsActive,frames,time:last,level,negative,leakage,bytes:positions.byteLength+colors.byteLength+alpha.byteLength,temporaryTriangleIndexReleased:tri.length===0&&indexes.every(i=>!i.grid)}}
return{update,probe,setEnabled(v){on=!!v;rain.visible=on;},setNegative(v){negative=!!v},dispose(){scene.remove(rain);g.dispose();mat.dispose()}};
}
