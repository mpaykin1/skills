// Independent projective camera coverage guard. No depth/motion synthesis and no positive mask bypass.
// A conservative negative predicate causes only the original genuine renderer to run.
const finite=a=>a&&Array.from(a).every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const rows=m=>[[m[0],m[4],m[8]],[m[1],m[5],m[9]],[m[2],m[6],m[10]]];
const mul32=(a,b)=>{const c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c;};
const mv=(m,v)=>[0,1,2,3].map(i=>v.reduce((s,x,j)=>s+m[j*4+i]*x,0));
const same=(a,b)=>a?.length===b?.length&&Array.from(a).every((x,i)=>x===b[i]);
const canonical=p=>p?.length===16&&finite(p)&&p[0]>0&&p[5]>0&&p[10]<-1&&p[11]===-1&&p[14]<0&&[1,2,3,4,6,7,8,9,12,13,15].every(k=>p[k]===0);
const rigid=(v,e)=>{
 if(v?.length!==16||!finite(v)||!finite(e)||e.length!==3||[3,7,11].some(k=>v[k]!==0)||v[15]!==1)return false;
 const a=rows(v),err=Math.max(...a.flatMap((r,i)=>a.map((s,j)=>Math.abs(dot(r,s)-(i===j?1:0)))));
 const det=dot(a[0],[a[1][1]*a[2][2]-a[1][2]*a[2][1],a[1][2]*a[2][0]-a[1][0]*a[2][2],a[1][0]*a[2][1]-a[1][1]*a[2][0]]);
 return err<2e-6&&Math.abs(det-1)<2e-6&&a.every((r,i)=>Math.abs(dot(r,e)+v[12+i])<=2e-6*(1+Math.hypot(...e)));
};
// Expanded 8-ULP-relative interval for this native highp float diagnostic, with underflow pad.
// This is not a cross-hardware assertion about every GLSL implementation. The only runtime
// decision it can make is a safe early return to the genuine current renderer.
const E=2**-20,TINY=2**-120,iv=x=>[x,x];
const expand=(a,b)=>{let m=Math.max(Math.abs(a),Math.abs(b)),d=E*m+TINY;return [a-d,b+d];};
const add=(a,b)=>expand(a[0]+b[0],a[1]+b[1]);
const neg=a=>[-a[1],-a[0]];
const sub=(a,b)=>add(a,neg(b));
const mul=(a,b)=>{const x=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return expand(Math.min(...x),Math.max(...x));};
const div=(a,b)=>{if(b[0]<=0&&b[1]>=0)throw Error('interval denominator');return mul(a,expand(1/b[1],1/b[0]));};
const sq=a=>{let u=a[0]*a[0],v=a[1]*a[1];return expand(a[0]<=0&&a[1]>=0?0:Math.min(u,v),Math.max(u,v));};
const sqrt=a=>{if(a[1]<0)throw Error('negative norm');return expand(Math.sqrt(Math.max(0,a[0])),Math.sqrt(Math.max(0,a[1])));};
const imv=(m,a)=>[0,1,2,3].map(i=>a.reduce((s,x,j)=>add(s,mul(iv(m[j*4+i]),x)),iv(0)));
function cornerBounds(old,camera,w,h,x,y){
 const dst=[div(iv(x+.5),iv(w)),div(iv(y+.5),iv(h))],clip=dst.map(u=>sub(mul(u,iv(2)),iv(1))).concat([iv(1),iv(1)]),a=imv(camera.inverseVP,clip);
 if(a[3][0]<=0)throw Error('target far point interval');
 const eye=camera.eye.map(v=>iv(Math.fround(v))),oe=old.eye.map(v=>iv(Math.fround(v))),dir=a.slice(0,3).map((v,i)=>sub(div(v,a[3]),eye[i])),n=sqrt(dir.map(sq).reduce(add));
 if(n[0]<=0)throw Error('target direction interval');
 const pos=dir.map((v,i)=>add(oe[i],mul(div(v,n),iv(20)))).concat([iv(1)]),q=imv(old.vp,pos);
 if(q[3][0]<=0)throw Error('old projection denominator interval');
 return [0,1].map(i=>add(mul(div(q[i],q[3]),iv(.5)),iv(.5)));
}
function projectedCorners(old,camera,w,h){
 const coords=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]],eye=old.eye.map(Math.fround),xyz=[];
 const e=mv(old.vp,[...eye,1]);
 for(const [x,y]of coords){
  const hp=mv(camera.inverseVP,[2*(x+.5)/w-1,2*(y+.5)/h-1,1,1]);
  if(!(hp[3]>0))throw Error('nominal far projection');
  const d=hp.slice(0,3).map((v,i)=>v-eye[i]*hp[3]),n=Math.hypot(...d),k=mv(old.vp,[...d,0]);
  if(!Number.isFinite(n)||!(k[3]>0))throw Error('nominal ray denominator');
  xyz.push({x,y,k,n,uv:[.5+.5*k[0]/k[3],.5+.5*k[1]/k[3]]});
 }
 // D(target xy) and K(target xy) are affine. K.w stays positive over the
 // pixel-centre rectangle; each K.xy/K.w is linear-fractional and its extrema
 // are at corners. The residual finite old-eye term E*||D||/20 is bounded
 // using convex norm maximum at corners, and positive minimum K.w.
 const minW=Math.min(...xyz.map(c=>c.k[3])),maxN=Math.max(...xyz.map(c=>c.n)),ew=Math.abs(e[3])*maxN/20,minSafeW=minW-ew;
 if(!(minSafeW>0))throw Error('nominal perturbed positive denominator not proven');
 const min=[0,1].map(i=>Math.min(...xyz.map(c=>c.uv[i]))),max=[0,1].map(i=>Math.max(...xyz.map(c=>c.uv[i])));
 const pad=[0,1].map(i=>.5*(Math.abs(e[i])*maxN/20+Math.max(Math.abs(2*min[i]-1),Math.abs(2*max[i]-1))*ew)/minSafeW);
 return {coords:xyz.map(({x,y,uv})=>({x,y,uv})),min:min.map((v,i)=>v-pad[i]),max:max.map((v,i)=>v+pad[i]),oldEyeProjectionResidual:e.slice(0,4),minDirectionW:minW,nominalEyeResidualPadding:pad};
}
export function rotationCoverageCertificate({old,camera,width:w,height:h,overscan,angleDeg,highpBits=23,maxAngleDeg=4}){
 const abstain=reason=>({eligible:false,reason,earlyReject:false,positiveBypass:false});
 if(!old||!camera||!same(old.eye,camera.eye))return abstain('not-exact-same-eye');
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w>8192||h>8192||highpBits<23||!Number.isFinite(highpBits))return abstain('viewport-or-highp-contract');
 if(!canonical(old.projection)||!canonical(camera.projection)||!rigid(old.view,old.eye)||!rigid(camera.view,camera.eye))return abstain('canonical-rigid-perspective-required');
 if(!finite(old.vp)||!finite(camera.vp)||!finite(old.inverseVP)||!finite(camera.inverseVP)||old.vp.length!==16||camera.vp.length!==16||old.inverseVP.length!==16||camera.inverseVP.length!==16||!same(mul32(old.projection,old.view),old.vp)||!same(mul32(camera.projection,camera.view),camera.vp))return abstain('vp-source-factorization-mismatch');
 const pr=old.projection,np=camera.projection;
 if(pr[10]!==np[10]||pr[14]!==np[14]||!Number.isFinite(overscan)||overscan<1||overscan>1.25||Math.abs(pr[0]-Math.fround(np[0]/overscan))>1e-7||Math.abs(pr[5]-Math.fround(np[5]/overscan))>1e-7)return abstain('same-projection-depth-and-overscan-required');
 const a=rows(old.view)[2],b=rows(camera.view)[2],ang=Math.acos(Math.max(-1,Math.min(1,dot(a,b)/Math.hypot(...a)/Math.hypot(...b))))*180/Math.PI;
 if(!Number.isFinite(angleDeg)||angleDeg<0||angleDeg>maxAngleDeg||!Number.isFinite(ang)||ang>maxAngleDeg+1e-5)return abstain('actual-rotation-limit');
 try{
  const nominal=projectedCorners(old,camera,w,h),border=[.5/w,.5/h],corners=nominal.coords.map(c=>({...c,bounds:cornerBounds(old,camera,w,h,c.x,c.y)})),definitelyOutside=[];
  for(const c of corners)for(let i=0;i<2;i++){
   if(c.bounds[i][1]<=border[i]||c.bounds[i][0]>=1-border[i])definitelyOutside.push({x:c.x,y:c.y,axis:i,range:c.bounds[i]});
  }
  const nominalContained=nominal.min.every((v,i)=>v>border[i])&&nominal.max.every((v,i)=>v<1-border[i]),intervalCornersContained=corners.every(c=>c.bounds.every((v,i)=>v[0]>border[i]&&v[1]<1-border[i]));
  const near=pr[14]/(pr[10]-1),far=pr[14]/(pr[10]+1);
  return{eligible:true,actualRotationDeg:ang,near,far,rect:[w,h],border,nominalContained,intervalCornersContained,nominal,cornerBounds:corners,definitelyOutside,earlyReject:definitelyOutside.length>0,positiveBypass:false,reason:definitelyOutside.length?'rotation-source-frustum-uncovered':nominalContained&&intervalCornersContained?'contained-corners-depth-mask-still-required':'indeterminate-coverage-depth-mask-still-required'};
 }catch(e){return abstain(String(e));}
}
// Independent f32 emulation of the exact original R2 coverage shader (not depth validation).
export function shaderCoverageF32(old,camera,w,h,x,y){
 const F=Math.fround,A=(a,b)=>F(F(a)+F(b)),M=(a,b)=>F(F(a)*F(b)),D=(a,b)=>F(F(a)/F(b)),mat=(m,v)=>[0,1,2,3].map(i=>v.reduce((s,q,j)=>A(s,M(m[j*4+i],q)),0));
 const dst=[D(x+.5,w),D(y+.5,h)],clip=dst.map(v=>A(M(v,2),-1)).concat([1,1]),q=mat(camera.inverseVP,clip),r=q.slice(0,3).map((v,i)=>A(D(v,q[3]),-F(camera.eye[i]))),len=F(Math.sqrt(r.reduce((s,x)=>A(s,M(x,x)),0))),e=r.map((v,i)=>A(F(old.eye[i]),M(D(v,len),20))).concat([1]),v=mat(old.vp,e),uv=v.slice(0,2).map(q=>A(M(D(q,v[3]),.5),.5));
 return{uv,inside:uv[0]>D(.5,w)&&uv[0]<A(1,-D(.5,w))&&uv[1]>D(.5,h)&&uv[1]<A(1,-D(.5,h))};
}
