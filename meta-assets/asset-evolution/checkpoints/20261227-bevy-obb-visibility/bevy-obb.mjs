// Derived from Bevy v0.20.0, crates/bevy_camera/src/primitives.rs
// Aabb::relative_radius and Frustum::intersects_obb (MIT OR Apache-2.0).
// Conservative port for existing JS/WebGL static batches; not the Rust engine.
// Layout per instance: world center, then 3 transformed local half-axis vectors.
function bevyObbKeep(b,i,p,padding=.001) {
  const o=12*i;
  const cx=b[o],cy=b[o+1],cz=b[o+2];
  if (!Number.isFinite(cx+cy+cz)) return true;
  for(let k=0;k<24;k+=4) {
    const x=p[k],y=p[k+1],z=p[k+2],d=p[k+3];
    const r=Math.abs(x*b[o+3]+y*b[o+4]+z*b[o+5])
           +Math.abs(x*b[o+6]+y*b[o+7]+z*b[o+8])
           +Math.abs(x*b[o+9]+y*b[o+10]+z*b[o+11]);
    const distance=x*cx+y*cy+z*cz+d;
    // Bevy uses <=0; keep exact tangency and allow for JS/Float32
    // matrix/plane rounding so no legitimate border pixel is lost.
    const guard=padding+2e-6*(Math.abs(cx)+Math.abs(cy)+Math.abs(cz)+Math.abs(d)+r);
    if(Number.isFinite(distance+r)&&distance+r < -guard)return false;
  }
  return true;
}
function bevyObbCompact(ids,b,p,padding=.001) {
  let n=0;
  for(let j=0;j<ids.length;j++){const id=ids[j];if(bevyObbKeep(b,id,p,padding))ids[n++]=id;}
  return ids.subarray(0,n);
}
export {bevyObbKeep,bevyObbCompact};
