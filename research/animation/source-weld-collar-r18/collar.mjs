// Source-neutral primitives for a source-derived sampled collar. No owner mesh or parameters.
export function fnvBytes(a){
 if(!ArrayBuffer.isView(a))throw Error('typed array required');
 let h=2166136261;for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619);return h>>>0
}
export function roundEven(x){
 if(!Number.isFinite(x))throw Error('finite coefficient required');
 const f=Math.floor(x),r=x-f;return r>.5||r===.5&&f%2!==0?f+1:f
}
export function coefficientDelta(q0,q1,s0,s1,z,grouped=false,snapGrid=1048576){
 if(!Number.isFinite(z)||z<0||z>1||!Number.isInteger(q0)||!Number.isInteger(q1)||Math.abs(q0)>32767||Math.abs(q1)>32767||!Number.isFinite(s0)||!Number.isFinite(s1)||s0<=0||s1<=0||!Number.isSafeInteger(snapGrid)||snapGrid<=0)throw Error('invalid bounded coefficient');
 const v=z*(q0*s0)+z*z*(q1*s1);return grouped?roundEven(v*snapGrid)/snapGrid:v
}
// Exact decoded Float32 welded order and sparse selection. Only valid for fixed source signature.
export function mapWelds(source,selected,expectedCount,expectedHash){
 if(!(source instanceof Float32Array)||source.length%3||!source.length||fnvBytes(source)!==expectedHash||!Array.isArray(selected)||!selected.length||selected.some((v,i)=>!Number.isSafeInteger(v)||v<0||i>0&&v<=selected[i-1]))throw Error('invalid source/target');
 const len=source.length/3,order=new Uint32Array(len),local=new Int32Array(len),rep=new Uint32Array(selected.length);local.fill(-1);
 for(let i=0;i<len;i++){if(!Number.isFinite(source[i*3])||!Number.isFinite(source[i*3+1])||!Number.isFinite(source[i*3+2]))throw Error('nonfinite source');order[i]=i}
 order.sort((a,b)=>source[3*a]-source[3*b]||source[3*a+1]-source[3*b+1]||source[3*a+2]-source[3*b+2]||a-b);
 let wid=-1,last=-1,loc=-1,chosen=-1;
 for(const i of order){const j=i*3,k=last*3;if(last<0||source[j]!==source[k]||source[j+1]!==source[k+1]||source[j+2]!==source[k+2]){wid++;last=i;if(wid===selected[loc+1]){loc++;chosen=wid;rep[loc]=i}}
  if(wid===chosen&&loc>=0)local[i]=loc
 }
 if(wid+1!==expectedCount||loc+1!==selected.length)throw Error('weld signature mismatch');
 return {local,rep};
}
// The local normal arc transports the source split normal, not a replacement smooth normal.
export function transportNormal(oldSum,newSum,authored,dotMin=.95){
 const l=Math.hypot(...oldSum),m=Math.hypot(...newSum);
 if(!(l>1e-14&&m>1e-14)||!Number.isFinite(l+m))throw Error('degenerate normal neighborhood');
 const [x,y,z]=oldSum.map(v=>v/l),[X,Y,Z]=newSum.map(v=>v/m),dot=Math.max(-1,Math.min(1,x*X+y*Y+z*Z));
 if(dot<dotMin)throw Error('normal arc exceeds allowed region');
 const a=y*Z-z*Y,b=z*X-x*Z,c=x*Y-y*X,v=1/(1+dot),[nx,ny,nz]=authored;
 const cx=b*nz-c*ny,cy=c*nx-a*nz,cz=a*ny-b*nx;
 const out=[nx+cx+v*(b*cz-c*cy),ny+cy+v*(c*cx-a*cz),nz+cz+v*(a*cy-b*cx)];
 const n=Math.hypot(...out);if(!(n>0&&Number.isFinite(n)))throw Error('invalid authored normal');return out.map(x=>x/n)
}

// Never discard a pending restore upload when an alternate articulation is applied
// before the renderer has consumed the old ranges. Ranges are component units.
export function mergeUploadRanges(pending,incoming){
 const rows=[...pending,...incoming].map(r=>{
  if(!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.count)||r.start<0||r.count<=0||!Number.isSafeInteger(r.start+r.count))throw Error('invalid update range');return[r.start,r.start+r.count]
 }).sort((a,b)=>a[0]-b[0]),merged=[];
 for(const row of rows){const v=merged.at(-1);if(v&&row[0]<=v[1])v[1]=Math.max(v[1],row[1]);else merged.push(row)}
 return merged.map(([start,end])=>({start,count:end-start}))
}
