// Generic source triangle SAT intersection, exact original protected solid mesh boundaries.
// For moving foliage, expanded per-instance bounds are a conservative all-phase rejection.
function boxFor(T,tri){return new T.Box3().setFromPoints(tri);}
const meshTriangles=(T,g,matrix,testBox)=>{const p=g.attributes.position,ix=g.index,out=[];for(let j=0;j<(ix?.count??p.count);j+=3){const tri=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(j+k):j+k).applyMatrix4(matrix));const box=boxFor(T,tri);if(!testBox||box.intersectsBox(testBox))out.push({tri,box,face:j/3,ids:[0,1,2].map(k=>ix?ix.getX(j+k):j+k)});}return out};
const E=1e-8;
export function triIntersects(T,A,B){
 const e=(v)=>[v[1].clone().sub(v[0]),v[2].clone().sub(v[1]),v[0].clone().sub(v[2])],ea=e(A),eb=e(B),na=ea[0].clone().cross(ea[1]),nb=eb[0].clone().cross(eb[1]);
 const axes=[na,nb,...ea.flatMap(a=>eb.map(b=>a.clone().cross(b))),...ea.map(a=>a.clone().cross(na)),...eb.map(b=>b.clone().cross(nb))];
 for(const n of axes){if(n.lengthSq()<1e-24)continue;n.normalize();const a=A.map(v=>v.dot(n)),b=B.map(v=>v.dot(n));if(Math.max(...a)<Math.min(...b)-E||Math.max(...b)<Math.min(...a)-E)return false;}return true;
}
export function geometryTopology(T,g){
 const edges=new Map(),p=g.attributes.position,tri=meshTriangles(T,g,new T.Matrix4()),bad=[],vol=[];let minArea=Infinity;
 for(const {ids,tri:t,face}of tri){const area=t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).length()/2;minArea=Math.min(minArea,area);if(area<1e-10)bad.push(face);vol.push(t[0].dot(t[1].clone().cross(t[2]))/6);for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],q=[Math.min(a,b),Math.max(a,b)].join(':'),r=edges.get(q)??[0,0];r[0]++;r[1]+=a<b?1:-1;edges.set(q,r);}}
 let crossing=0,pairs=0;for(let i=0;i<tri.length;i++)for(let j=i+1;j<tri.length;j++){const a=tri[i],b=tri[j];if(a.ids.some(x=>b.ids.includes(x))||!a.box.intersectsBox(b.box))continue;pairs++;if(triIntersects(T,a.tri,b.tri))crossing++;}
 return{vertices:p.count,triangles:tri.length,minArea,volume:vol.reduce((a,b)=>a+b,0),boundary:[...edges.values()].filter(e=>e[0]===1).length,nonManifold:[...edges.values()].filter(e=>e[0]>2).length,orientation:[...edges.values()].filter(e=>e[0]===2&&e[1]!==0).length,degenerate:bad.length,selfCrossing:crossing,nonAdjacentPairs:pairs};
}
export function protectedClearance(T,root,tram,q){
 const inv=tram.matrixWorld.clone().invert(),g=q.geometry,bounds=g.boundingBox.clone(),A=meshTriangles(T,g,new T.Matrix4(),bounds),hits=[],intended=[],broad=[],visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};let narrowPairs=0,instanceChecks=0,protectedMeshes=0;
 root.traverse(o=>{
 if(!o.isMesh||!visible(o))return;const m=inv.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;
 if(!p)return;const base=o.geometry.boundingBox??new T.Box3().setFromBufferAttribute(p);
 const test=(mat,tag,move=0)=>{const box=base.clone().applyMatrix4(mat);if(move>0)box.expandByScalar(move);
 if(!box.intersectsBox(bounds))return;
 if(move>0){hits.push({name:o.name,tag,reason:'conservative animated swept box'});return;}
 broad.push({name:o.name,group:o.parent.name,tag});
 const B=meshTriangles(T,o.geometry,mat,bounds);
 let c=0;for(const a of A)for(const b of B)if(a.box.intersectsBox(b.box)){narrowPairs++;if(triIntersects(T,a.tri,b.tri))c++;}
 if(c){const record={name:o.name,group:o.parent.name,tag,intersections:c};if(o===q.owner||o===q.back)intended.push(record);else hits.push(record);}
 };
 if(o.isInstancedMesh){const iM=new T.Matrix4();for(let j=0;j<o.count;j++){o.getMatrixAt(j,iM);instanceChecks++;const mat=m.clone().multiply(iM),sway=/leaves/.test(o.name)?new T.Vector3(0,0,.034).applyMatrix4(mat).sub(new T.Vector3().setFromMatrixPosition(mat)).length():0;test(mat,j,sway);}}
 else{protectedMeshes++;test(m,null);}
 });
 return{hits,intended,broad,narrowPairs,instanceChecks,protectedMeshes};
}
