/* Scoped source-derived damaged tram upper door guide. No new map or light.
 * Existing source false upper guide and corresponding cap remain in immutable
 * OFF. Only positive-side damaged leaf gets actual captured upper sliding shoes.
 * No full door operation/animation, no lower / opposite-side repair claim.
 */
const EPS=4e-6;
function localBounds(T,o,inv){const a=o.geometry.attributes.position,b=new T.Box3().makeEmpty(),m=inv.clone().multiply(o.matrixWorld),v=new T.Vector3();for(let i=0;i<a.count;i++)b.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(m));return b;}
function hitLocal(T,o,inv,p,d){const ray=new T.Ray(new T.Vector3(...p),new T.Vector3(...d)),a=o.geometry.attributes.position,I=o.geometry.index?.array,n=I?.length??a.count,m=inv.clone().multiply(o.matrixWorld),out=[];
 for(let i=0;i<n;i+=3){const t=[i,i+1,i+2].map(k=>new T.Vector3().fromBufferAttribute(a,I?.[k]??k).applyMatrix4(m)),q=ray.intersectTriangle(...t,false,new T.Vector3());if(q)out.push(q)}return out;}
function section(T,parent,m,name,xy,z0,z1){
 const s=new T.Shape();xy.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();let g=new T.ExtrudeGeometry(s,{depth:z1-z0,steps:1,bevelEnabled:false,curveSegments:1});g.translate(0,0,z0);
 const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,A=new Float32Array(P.count*3);
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i));A.set([x,y,z],3*i);if(nx>=ny&&nx>=nz)U.setXY(i,z/1.42,y/1.42);else if(ny>=nz)U.setXY(i,x/1.42,z/1.42);else U.setXY(i,x/1.42,y/1.42);}
 g.setAttribute('sourceMetres',new T.BufferAttribute(A,3));U.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 const o=new T.Mesh(g,m);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
function rect(x0,x1,y0,y1){return[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
export function installTramGuideC24(T,tram,M,{enabled=true}={}){
 if(!enabled)return {enabled:false,scope:'exact untouched source OFF'};
 tram.updateMatrixWorld(true);const inv=tram.matrixWorld.clone().invert(),items=[];
 tram.traverse(o=>{if(o.isMesh&&o.visible&&!o.isInstancedMesh)items.push({o,b:localBounds(T,o,inv)})});
 const leaf=items.find(v=>v.o.name==='door leaf top'&&v.b.min.x>1),upper=items.find(v=>v.o.name==='door sliding guide track'&&v.b.min.x>1&&v.b.min.y>1.5);
 const fascia=items.find(v=>v.o.name==='door upper fascia above opening'&&v.b.min.x>1),belt=items.find(v=>v.o.name==='upper continuous belt beam'&&v.b.min.x>1);
 const door=tram.userData.std03?.doorOpenings?.find(d=>d.side===1);
 if(!leaf||!upper||!fascia||!belt||!door)throw Error('C24 actual source anchors absent');
 const L=leaf.b,U=upper.b,F=fascia.b,B=belt.b,zc=door.z;
 // Calibrated guard on real original dimensions, not a generic fabricated rail.
 if(Math.abs(L.max.x-1.436)>EPS||Math.abs(L.min.z-2.597)>EPS||Math.abs(L.max.z-2.917)>EPS||Math.abs(zc-3.44)>EPS||Math.abs(F.max.x-1.3955)>EPS||Math.abs(B.max.x-1.37)>EPS||Math.abs(U.max.x-1.306)>EPS)throw Error('C24 source dimensions differ; recalibrate');
 if(!(U.min.y>=B.min.y&&U.max.y<=B.max.y&&U.max.x<=B.max.x&&L.min.x-U.max.x>.065))throw Error('C24 source issue no longer present');
 const g=new T.Group();g.name='C24 retained damaged upper sliding-door carriage';
 // Cross-section below old gutter lugs: 20mm closed C-channel, integral lips
 // with captured shoe, not two overlapping decorative rails.
 const x0=F.max.x+.0135,x1=L.max.x-.007,y0=L.min.y+.0165,y1=L.max.y-.0235,th=.004,xl=x1-.004,lip=.005;
 const z0=L.min.z-.017,z1=zc+.58,lo=y0+th,hi=y1-th,gapLo=lo+lip,gapHi=hi-lip;
 if(!(x0+th<xl&&xl<x1&&gapHi>gapLo+.011))throw Error('invalid physical guide profile');
 const railXY=[[x0,y0],[x1,y0],[x1,gapLo],[xl,gapLo],[xl,lo],[x0+th,lo],[x0+th,hi],[xl,hi],[xl,gapHi],[x1,gapHi],[x1,y1],[x0,y1]];
 const rail=section(T,g,M.frame,'C24 closed-section captured upper guide profile',railXY,z0,z1);
 const capX=L.max.x-.0035,capY=1.945;
 const capXY=[[capX,capY],[L.max.x,capY],[L.max.x,L.max.y],[x1-.0005,L.max.y],[x1-.0005,L.max.y-.005],[capX,L.max.y-.005]];
 const cap=section(T,g,M.frame,'C24 folded retained door steel cap',capXY,L.min.z,L.max.z);
 const shoes=[],pads=[],attachments=[];
 const shoeY=(gapLo+gapHi)*.5,neck=.005;
 for(const z of [L.min.z+.088,L.max.z-.088]){
  const sx=x0+th+.001,ex=xl-.001,ny0=shoeY-neck*.5,ny1=shoeY+neck*.5;
  const p=[[sx,lo],[ex,lo],[ex,ny0],[capX,ny0],[capX,ny1],[ex,ny1],[ex,hi-.001],[sx,hi-.001]];
  shoes.push(section(T,g,M.trim,'C24 captured worn bronze-iron sliding shoe',p,z-.021,z+.021));
 }
 // Support each shim by nine actual source face rays. Use only existing planar
 // fascia/top rail surface. Reject incompatible/damaged host instead of clipping.
 for(const z of [L.min.z+.123,zc-.33,zc+.07,zc+.46]){
  const ys=[1.970,1.975,1.980],zs=[z-.012,z,z+.012],sample=[];
  for(const y of ys)for(const zz of zs){let hits=[];
   for(const v of items){if(v===leaf||v===upper||v.b.min.y>y||v.b.max.y<y||v.b.min.z>zz||v.b.max.z<zz||v.b.min.x>x0+EPS)continue;
    for(const h of hitLocal(T,v.o,inv,[x0,y,zz],[-1,0,0]))if(h.x<=x0+EPS)hits.push({o:v.o,x:h.x});}
   hits.sort((a,b)=>b.x-a.x);const h=hits[0];if(!h||!/^(door upper fascia above opening|sill\/top rail profile)$/.test(h.o.name))throw Error('C24 shim missing actual source support');sample.push(h);}
  const sx=Math.max(...sample.map(q=>q.x)),mn=Math.min(...sample.map(q=>q.x));if(x0-sx<.001||x0-sx>.022||sx-mn>EPS||sample.some(v=>v.o!==sample[0].o))throw Error('C24 shim support not planar/exact');const pad=section(T,g,M.frame,'C24 source-fitted welded mounting shim',rect(sx,x0,ys[0],ys[2]),zs[0],zs[2]);pads.push(pad);attachments.push({pad,receiver:sample[0].o,rayCount:sample.length,receiverX:sx,gap:x0-sx,spread:sx-mn});}
 const frozenOld=[upper.o,leaf.o],oldVis=frozenOld.map(o=>o.visible);for(const o of frozenOld)o.visible=false;
 // Component registered by original frame group. No global light or source map.
 const host=upper.o.parent;host.add(g);tram.updateMatrixWorld(true);
 return{enabled:true,group:g,rail,cap,shoes,pads,attachments,old:frozenOld,restore(){g.removeFromParent();frozenOld.forEach((o,i)=>o.visible=oldVis[i]);tram.updateMatrixWorld(true)},probe(){return{enabled:true,scope:'positive-side upper carriage only; lower and opposite side original mechanisms remain unqualified',actualOriginalGap:L.min.x-U.max.x,sourceUpperGuideInsideBeltY:[U.min.y,U.max.y],sourceOrigin:[upper.o.name,leaf.o.name],section:{x0,x1,y0,y1,lo,hi,gapLo,gapHi,z0,z1},newParts:g.children.length,shoes:shoes.length,mounts:attachments.map(({receiver,rayCount,receiverX,gap,spread})=>({receiver:receiver.name,rayCount,receiverX,gap,spread})),motion:'static jammed discarded tram; no simulated new animation'}}};
}
