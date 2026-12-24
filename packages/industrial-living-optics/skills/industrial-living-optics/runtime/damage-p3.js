// P3: replace the actual cast concrete plinth mesh with bounded 3-D edge spalling.
// One closed surface; original anchors, snow, machine pivots and transport unmodified.
const DG={roots:0,slabs:0,triangles:0,originalTriangles:0,notches:0,maxErosion:0,skipped:0,flaps:0,flapTriangles:0};
const dgRoots=[],dgConcrete=coConcrete.clone();
dgConcrete.vertexColors=true;dgConcrete.roughness=.94;
dgConcrete.color.setHex(0x9ba5ab);
// Small shared procedural cement/stone texture: physical pores, irregular pebbles,
// rough mineral patches and subtle color/bump variation, no radial triangle color bands.
function dgConcreteMaps(){let c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=128;let cx=c.getContext('2d'),bx=b.getContext('2d'),im=cx.createImageData(128,128),bm=bx.createImageData(128,128),stones=[];for(let i=0;i<180;i++)stones.push([dgHash(i,21)*128,dgHash(i,23)*128,1+dgHash(i,29)*3.6,dgHash(i,31)]);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){let z=(y*128+x)*4,grain=dgHash(x,y)-.5,mottle=.10*Math.sin(x*.098+Math.sin(y*.13)*2)+.055*Math.cos(y*.19+x*.075)+.028*Math.sin(x*.52+y*.34),stone=0,depth=0;
 for(let a of stones){let dx=Math.min(Math.abs(x-a[0]),128-Math.abs(x-a[0])),dy=Math.min(Math.abs(y-a[1]),128-Math.abs(y-a[1])),r=Math.hypot(dx,dy*1.2)/a[2];if(r<1){let mask=Math.min(1,(1-r)*4);stone+=(a[3]-.43)*mask*.26;depth=Math.max(depth,mask*.3);}}
 let v=Math.max(.4,Math.min(.98,.81+mottle+grain*.13+stone));im.data[z]=Math.round(255*v);im.data[z+1]=Math.round(255*v*.985);im.data[z+2]=Math.round(255*v*.958);im.data[z+3]=255;let h=Math.max(0,Math.min(255,128+grain*45+depth*110+mottle*75));bm.data[z]=bm.data[z+1]=bm.data[z+2]=h;bm.data[z+3]=255;}
 cx.putImageData(im,0,0);bx.putImageData(bm,0,0);let a=new T.CanvasTexture(c),h=new T.CanvasTexture(b);for(let t of [a,h]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());}a.colorSpace=T.SRGBColorSpace;return{a,h};}
const dgMaps=dgConcreteMaps();dgConcrete.map=dgMaps.a;dgConcrete.bumpMap=dgMaps.h;dgConcrete.bumpScale=.014;
function dgHash(a,b){let s=Math.sin(a*127.1+b*311.7+5.73)*43758.5453123;return s-Math.floor(s);}
function dgContour(w,d,h,seed,n=24){
 if(![w,d,h,seed].every(Number.isFinite)||w<1||d<1||h<.25||n<16||n>64||n%4!==0)throw Error('invalid plinth dimensions');
 let loops=[],N=4*n,levels=[0,.12,.38,.69,.90,1],profiles=[],min=Math.min(w,d),bevel=Math.min(.026,h*.06);
 // Every recess vanishes well before the anchor zones at corners. No through-holes.
 for(let side=0;side<4;side++){let centers=[.28+.035*dgHash(seed,side),.52+.04*dgHash(seed+5,side),.72-.04*dgHash(seed+10,side)];let widths=centers.map((_,k)=>.070+.037*dgHash(seed+side*17,k));let depths=centers.map((_,k)=>.062+.093*dgHash(seed+side*31,k));
  for(let j=0;j<n;j++){let u=j/n,edge=Math.max(0,Math.min(1,(u-.19)*12, (.81-u)*12)),spalls=centers.map((v,k)=>depths[k]*Math.max(0,1-Math.abs(u-v)/widths[k]));profiles.push({side,u,edge,spall:Math.max(...spalls)*edge,grain:(dgHash(seed+side*23,j)-.5)*.018*edge});}}
 for(let k=0;k<levels.length;k++){let s=levels[k],ring=[];for(let j=0;j<N;j++){let p=profiles[j],{side,u,edge,spall,grain}=p,
  // Jagged layers: deepest at the fracture shoulder, top cap remains supported.
  lateral=([.05,.20,.69,1,.83,.44][k])*spall+grain*(k===0||k===5?.35:1),inset=bevel*(k===0||k===5?1:0)+Math.max(0,lateral),
  y=h*s-(k===5?.25*spall:k===4?.16*spall:0);
  let x,z;if(side===0){x=-w/2+w*u;z=-d/2+inset;}else if(side===1){x=w/2-inset;z=-d/2+d*u;}else if(side===2){x=w/2-w*u;z=d/2-inset;}else{x=-w/2+inset;z=d/2-d*u;}
  // Corners must share exactly and keep old envelope outside anchor service area.
  if(u===0){x=(side===0||side===3?-1:1)*(w/2-bevel);z=(side<2?-1:1)*(d/2-bevel);}
  ring.push([x,y,z]);}loops.push(ring);}
 // Inner top ring is planar, outside the active machine base; no dents under supports.
 let inner=loops[5].map((p,j)=>{let {side,u,edge}=profiles[j],inset=.045+.18*edge;let x=p[0],z=p[2];if(side===0)z=-d/2+inset;if(side===1)x=w/2-inset;if(side===2)z=d/2-inset;if(side===3)x=-w/2+inset;if(u===0){x=Math.sign(x)*(w/2-.045);z=Math.sign(z)*(d/2-.045);}return[x,h,z];});
 return {loops:[...loops,inner],profiles,n:N,w,d,h,seed};
}
function dgTriangles(q){let tr=[],N=q.n,L=q.loops;function add(a,b,c,kind){tr.push({a,b,c,kind});}
 for(let k=0;k<L.length-1;k++)for(let i=0;i<N;i++){let j=(i+1)%N,kind=k===L.length-2?'shoulder':k===2||k===3?'fracture':'side';add(L[k][i],L[k+1][i],L[k][j],kind);add(L[k][j],L[k+1][i],L[k+1][j],kind);}
 for(let i=0;i<N;i++){let j=(i+1)%N;add([0,0,0],L[0][i],L[0][j],'bottom');add([0,q.h,0],L.at(-1)[j],L.at(-1)[i],'top');}
 return tr;
}
function dgCheck(q,tr){let edges=new Map(),minArea=Infinity,vol=0,notches=0,maxErosion=0;for(let v of q.profiles){if(v.spall>.035)notches++;maxErosion=Math.max(maxErosion,v.spall);}
 const key=v=>v.map(x=>x.toFixed(7)).join(',');
 for(let {a,b,c} of tr){let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],area=Math.hypot(...cr)*.5;minArea=Math.min(minArea,area);vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
 for(let [u,v] of [[a,b],[b,c],[c,a]]){let x=key(u),y=key(v),k=x<y?x+'|'+y:y+'|'+x,old=edges.get(k)||[0,0];old[0]++;old[1]+=x<y?1:-1;edges.set(k,old);}}
 const unsealed=[...edges.values()].filter(x=>x[0]!==2||x[1]!==0).length;
 if(!Number.isFinite(vol)||minArea<1e-7||unsealed||!(vol>q.w*q.d*q.h*.90&&vol<=q.w*q.d*q.h*1.001))throw Error('invalid plinth mesh '+JSON.stringify({vol,minArea,unsealed}));
 return{triangles:tr.length,minArea,unsealed,volume:vol,notches,maxErosion};}
function dgGeometry(q,tr){let p=[],n=[],u=[],colors=[];for(let i=0;i<tr.length;i++){let {a,b,c,kind}=tr[i],A=V(...a),B=V(...b),C=V(...c),normal=B.clone().sub(A).cross(C.clone().sub(A)).normalize(),random=dgHash(q.seed,i),m=kind==='fracture'?.50+.36*random:kind==='shoulder'?.67+.32*random:.82+.17*random;
 // Warm aggregate on fresh fracture, dark cold runoff at base, pale upper cement.
 let flat=kind==='top'||kind==='bottom',tint=kind==='fracture'?[m*1.12,m*.99,m*.84]:kind==='shoulder'?[m*1.04,m,m*.93]:[.89,.89,.91];
 for(let v of [a,b,c]){p.push(...v);n.push(...normal.toArray());let hor=Math.abs(normal.x)>Math.abs(normal.z)?v[2]:v[0];u.push((flat?v[0]:hor)*1.8,(flat?v[2]:v[1])*1.8);let speck=flat?.98:.93+.07*dgHash(v[0]+q.seed,v[2]+v[1]);colors.push(...tint.map(x=>Math.min(1,x*speck)));}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();return g;}
function dgBuild(g){if(g.userData.dgBuilt)return;let root=g.children.find(o=>o.userData.pickName==='Фундамент, опорные анкеры и снег');if(!root)return;
 let old=root.children.find(o=>o.isMesh&&!o.isInstancedMesh&&o.userData.partRanges?.length===1&&o.userData.partRanges[0][1].name==='Неровная бетонная плита');
 // Fail closed: do not touch a combined anchor/static batch or unknown geometry.
 if(!old||old.material!==coConcrete||old.userData.partRanges[0][0]!==old.geometry.attributes.position.count){DG.skipped++;return;}
 old.geometry.computeBoundingBox();let b=old.geometry.boundingBox,size=b.getSize(V()),center=b.getCenter(V()),seed=37+(g.userData.colType??0)*41+(g.userData.routeFraction!==undefined?13:0),q=dgContour(size.x,size.z,size.y,seed),tr=dgTriangles(q),proof=dgCheck(q,tr),geo=dgGeometry(q,tr);
 geo.translate(center.x,b.min.y,center.z);geo.computeBoundingBox();geo.computeBoundingSphere();let mesh=deMesh(geo,dgConcrete,root,0,0,0,'Сколотый литой фундамент: обнажённый заполнитель и неровные слои');mesh.name='dgSpalledPlinth';mesh.userData.dgProof={...proof,oldBounds:[b.min.toArray(),b.max.toArray()],oldTriangles:old.geometry.attributes.position.count/3,anchorProtected:true,seed};mesh.userData.dgObject=true;mesh.userData.partRanges=[[geo.attributes.position.count,{name:mesh.userData.pickName,center:geo.boundingBox.getCenter(V()).toArray(),size:geo.boundingBox.getSize(V()).toArray()}]];
 old.removeFromParent();old.geometry.dispose();g.userData.dgBuilt=true;root.userData.inspectParts=true;root.userData.foundryNetwork=true;root.userData.dgFoundation=true;dgRoots.push(root);DG.roots++;DG.slabs++;DG.triangles+=proof.triangles;DG.originalTriangles+=mesh.userData.dgProof.oldTriangles;DG.notches+=proof.notches;DG.maxErosion=Math.max(DG.maxErosion,proof.maxErosion);
}
// Genuine localised deformation of the existing fan inspection flap (not a decal).
// A compact support function keeps all mounting holes, hinge and polished perimeter fixed.
function dgDent(x,y,w,h,seed){let cx=.045*w,cy=(dgHash(seed,2)-.5)*h*.24,rx=w*.255,ry=h*.31,u=(x-cx)/rx,v=(y-cy)/ry,r=u*u+v*v;if(r>=1)return 0;return -.125*w*(1-r)*(1-r)*(1+.12*Math.sin(u*5+v*3));}
function dgBendGeometry(old,seed){let base=old.index?old.toNonIndexed():old.clone(),p=base.attributes.position,n=base.attributes.normal,u=base.attributes.uv;old.computeBoundingBox();let b=old.boundingBox,sz=b.getSize(V()),center=b.getCenter(V()),out=[],norm=[],uv=[],maxD=0,edgeMax=0,minArea=Infinity;
 const point=i=>({p:V().fromBufferAttribute(p,i),n:V().fromBufferAttribute(n,i),u:u?new T.Vector2().fromBufferAttribute(u,i):new T.Vector2()});
 const mix=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),u:a.u.clone().lerp(b.u,t)});
 function emit(a,b,c,depth){if(depth){let ab=mix(a,b,.5),bc=mix(b,c,.5),ca=mix(c,a,.5);emit(a,ab,ca,depth-1);emit(ab,b,bc,depth-1);emit(ca,bc,c,depth-1);emit(ab,bc,ca,depth-1);return;}
 let pts=[];for(let v of [a,b,c]){let x=v.p.x-center.x,y=v.p.y-center.y,d=dgDent(x,y,sz.x,sz.y,seed),e=.0001,dx=(dgDent(x+e,y,sz.x,sz.y,seed)-dgDent(x-e,y,sz.x,sz.y,seed))/(2*e),dy=(dgDent(x,y+e,sz.x,sz.y,seed)-dgDent(x,y-e,sz.x,sz.y,seed))/(2*e);
 maxD=Math.max(maxD,Math.abs(d));if(Math.abs(x)>sz.x*.38||Math.abs(y)>sz.y*.4)edgeMax=Math.max(edgeMax,Math.abs(d));let q=v.p.clone();q.z+=d;pts.push(q);out.push(...q.toArray());norm.push(...V(v.n.x-v.n.z*dx,v.n.y-v.n.z*dy,v.n.z).normalize().toArray());uv.push(v.u.x,v.u.y);}
 minArea=Math.min(minArea,pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).length()*.5);}
 for(let i=0;i<p.count;i+=3)emit(point(i),point(i+1),point(i+2),2);base.dispose();
 if(maxD<.01||edgeMax>1e-7||minArea<1e-10||!out.every(Number.isFinite))throw Error('invalid flap dent '+JSON.stringify({maxD,edgeMax,minArea}));
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(out,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeBoundingSphere();geo.computeBoundingBox();return {geo,proof:{maxD,edgeMax,minArea,triangles:out.length/9,oldTriangles:old.attributes.position.count/3}};}
function dgFlap(g){if(g.userData.dgFlap||g.userData.colType!==1)return;let flap=g.getObjectByName('wmFanFlap'),m=flap?.children.find(o=>o.isMesh&&o.userData.pickName==='Погнутая крышка воздушного канала');if(!m)return;let old=m.geometry,r=dgBendGeometry(old,79+(g.userData.routeFraction!==undefined?17:0));m.geometry=r.geo;m.userData.dgDent=r.proof;m.name='dgDentedFlap';old.dispose();g.userData.dgFlap=true;DG.flaps++;DG.flapTriangles+=r.proof.triangles;}
const dgPrevMachine=lfMachine;lfMachine=function(g){dgPrevMachine(g);dgBuild(g);dgFlap(g);};
if(!window.__mapDonorOnly)for(let g of foRoots){dgBuild(g);dgFlap(g);}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){let prev=window.__world.finish;window.__world.finish=()=>{prev();for(let g of foRoots){dgBuild(g);dgFlap(g);}foCacheOccluders();worldDraw(W.t);};}
window.__industrialDamage={state:()=>({...DG,roots:dgRoots.length,items:dgRoots.map(r=>r.getObjectByName('dgSpalledPlinth')?.userData.dgProof)}),contour:dgContour,triangles:dgTriangles,check:dgCheck,dent:dgDent};
