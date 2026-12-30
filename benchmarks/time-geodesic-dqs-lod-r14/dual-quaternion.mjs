// Independent rigid-transform dual-quaternion blending (volume-preserving
// armature principle), no Blender GPL source copied. Quaternion xyzw order.
export function qmul(a,b){return[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]}
export function rigidDQ(m){
 let q,x=m[0],y=m[5],z=m[10],t=x+y+z;
 if(t>0){let s=Math.sqrt(t+1)*2;q=[(m[6]-m[9])/s,(m[8]-m[2])/s,(m[1]-m[4])/s,s*.25]}
 else if(x>y&&x>z){let s=Math.sqrt(1+x-y-z)*2;q=[.25*s,(m[4]+m[1])/s,(m[8]+m[2])/s,(m[6]-m[9])/s]}
 else if(y>z){let s=Math.sqrt(1+y-x-z)*2;q=[(m[4]+m[1])/s,.25*s,(m[9]+m[6])/s,(m[8]-m[2])/s]}
 else{let s=Math.sqrt(1+z-x-y)*2;q=[(m[8]+m[2])/s,(m[9]+m[6])/s,.25*s,(m[1]-m[4])/s]}
 let n=Math.hypot(...q);q=q.map(x=>x/n);if(q[3]<0)q=q.map(x=>-x);
 let d=qmul([m[12],m[13],m[14],0],q).map(x=>.5*x);return[q,d]
}
export function packDQ(matrices){let real=new Float32Array(matrices.length*4),dual=new Float32Array(matrices.length*4);for(let i=0;i<matrices.length;i++){let [r,d]=rigidDQ(matrices[i]);real.set(r,4*i);dual.set(d,4*i)}return{real,dual}}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function skinPoint(p,j,w,real,dual){
 let q=[0,0,0,0],d=[0,0,0,0],base=null;
 for(let i=0;i<4;i++){let a=w[i]/65535;if(!a)continue;let R=real.subarray(4*j[i],4*j[i]+4),D=dual.subarray(4*j[i],4*j[i]+4);if(!base)base=R;let sign=base[0]*R[0]+base[1]*R[1]+base[2]*R[2]+base[3]*R[3]<0?-1:1;for(let k=0;k<4;k++){q[k]+=a*R[k]*sign;d[k]+=a*D[k]*sign}}
 let n=Math.hypot(...q);if(n<1e-8)return p.slice();q=q.map(x=>x/n);d=d.map(x=>x/n);
 let v=q.slice(0,3),c=cross(v,p).map((x,i)=>x+q[3]*p[i]),rot=cross(v,c),t=qmul(d,[-q[0],-q[1],-q[2],q[3]]);
 return p.map((x,i)=>x+2*(rot[i]+t[i]))
}
