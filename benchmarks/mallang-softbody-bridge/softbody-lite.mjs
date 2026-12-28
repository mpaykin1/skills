// Source-derived compact client-side scalar kernels from MIT MallangPhysics (see upstream/LICENSE).
// This does not implement its UE GPU contact surface solver. Use only a validated artist mask.
export const saturate=x=>Math.max(0,Math.min(1,x));
export function compactC2(x){const q=saturate(x),w=(1-q)*(1-q);return x<1?w*w*(1+4*q):0}
export const surfaceAttachWeight=(distance,range)=>compactC2(saturate(Math.abs(distance)/Math.max(range,1e-3)*2-1));
export const fleshGate=paint=>paint>0?1:0;
export function softLimit(x,L,start=.7){if(!(L>0)||!(x>0))return 0;const k=saturate(start)*L;if(x<=k)return x;const span=L-k;if(span<=1e-6)return L;const t=Math.min((x-k)/(2*span),1);return k+span*(2*t-t*t)}
export function pressLimit(x,exact){return softLimit(x,1.3*exact,1/1.3)}
export function smoothCap(x,y,z,limit,start=.7){if(limit<=1e-5)return [0,0,0];const len=Math.hypot(x,y,z),c=softLimit(len,limit,start);const gain=len>c?c/Math.max(len,1e-5):1;return [x*gain,y*gain,z*gain]}
export function prepareSoftRegion(rest,paint){if(!(rest instanceof Float32Array)||rest.length%3||!(paint instanceof Float32Array)||paint.length!==rest.length/3)throw Error('explicit authored soft mask and source positions required');let ids=[];for(let i=0;i<paint.length;i++){if(!Number.isFinite(paint[i])||paint[i]<0||paint[i]>1)throw Error('invalid mask');if(paint[i]>0)ids.push(i)}return Uint32Array.from(ids)}
// Input displacement = existing contact/secondary inertia field, not authored body motion.
// Keep rest immutable, output distinct. Hard vertices always exact to rest. On OFF reset restores all.
export function applySoftField(rest,out,paint,ids,drive,limit,enabled=true){
 if(rest===out||rest.length!==out.length||paint.length!==rest.length/3||!(limit>=0&&Number.isFinite(limit))||drive.length!==3||!drive.every(Number.isFinite))throw Error('invalid softbody input');
 out.set(rest);
 if(!enabled)return out;
 for(const i of ids){const w=paint[i];if(!(w>0&&w<=1)||i>=paint.length)throw Error('invalid active vertex mask');const v=smoothCap(drive[0]*w,drive[1]*w,drive[2]*w,limit);out[3*i]+=v[0];out[3*i+1]+=v[1];out[3*i+2]+=v[2]}
 return out
}
// Efficient for a fixed bind/presentation source. The caller owns returned array and may not mutate it.
// For changing skinned positions call applySoftField with the current evaluated rest each frame.
export function createFixedSoftField(rest,paint,limit){
 if(!(limit>=0&&Number.isFinite(limit)))throw Error('invalid cap')
 const ids=prepareSoftRegion(rest,paint),base=rest.slice(),weights=paint.slice(),out=base.slice();
 return {out,active:ids.length,update(drive,enabled=true){
  if(drive.length!==3||!drive.every(Number.isFinite))throw Error('invalid drive');
  for(const i of ids){const w=weights[i],v=enabled?smoothCap(drive[0]*w,drive[1]*w,drive[2]*w,limit):[0,0,0];out[3*i]=base[3*i]+v[0];out[3*i+1]=base[3*i+1]+v[1];out[3*i+2]=base[3*i+2]+v[2]}
  return out;
 }};
}
