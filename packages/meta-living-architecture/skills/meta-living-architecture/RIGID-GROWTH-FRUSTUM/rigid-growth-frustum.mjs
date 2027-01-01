/** A conservative box for each rigid bone, including all growth in [0,1] and symmetric bounded wind. */
export function rigidGrowthBoxes(T,geometry,boneCount){
 const {position:P,vineRoot:R,vineWind:W,vineFlex:F,skinIndex:I,skinWeight:S}=geometry.attributes;
 if(![P,R,W,F,I,S].every(x=>x&&x.count===P.count)||!Number.isInteger(boneCount)||boneCount<1)return null;
 const out=new Map(),a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3();
 for(let i=0;i<P.count;i++){
  const k=I.getX(i),f=F.getX(i);if(!Number.isInteger(k)||k<0||k>=boneCount||S.getX(i)!==1||S.getY(i)!==0||S.getZ(i)!==0||S.getW(i)!==0||!Number.isFinite(f))return null;
  a.fromBufferAttribute(P,i);b.fromBufferAttribute(R,i);v.fromBufferAttribute(W,i).multiplyScalar(f);v.set(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));
  if(![...a.toArray(),...b.toArray(),...v.toArray()].every(Number.isFinite))return null;
  let q=out.get(k);if(!q){q={bone:k,local:new T.Box3(),world:new T.Box3()};out.set(k,q)}
  q.local.expandByPoint(p.copy(a).min(b).sub(v));q.local.expandByPoint(p.copy(a).max(b).add(v));
 }
 return out.size?out:null;
}
export function skinnedBoxes(T,mesh,boxes){
 if(!boxes)return false;
 const m=new T.Matrix4();
 for(const q of boxes.values()){
  const bone=mesh.skeleton.bones[q.bone],inverse=mesh.skeleton.boneInverses[q.bone];if(!bone||!inverse)return false;
  m.copy(mesh.matrixWorld).multiply(mesh.bindMatrixInverse).multiply(bone.matrixWorld).multiply(inverse).multiply(mesh.bindMatrix);
  if(!m.elements.every(Number.isFinite))return false;
  q.world.copy(q.local).applyMatrix4(m);
  const a=q.world.min,b=q.world.max,margin=Math.max(.01,Math.max(Math.abs(a.x),Math.abs(a.y),Math.abs(a.z),Math.abs(b.x),Math.abs(b.y),Math.abs(b.z))*2e-5);q.world.expandByScalar(margin);
 }return true;
}
export function safelyOutside(T,mesh,boxes,frustum){return skinnedBoxes(T,mesh,boxes)&&[...boxes.values()].every(q=>!frustum.intersectsBox(q.world))}
