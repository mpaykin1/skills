// Original META source-prep adapter, based on Filament v1.82.0 vMF equation.
// See docs and Apache-2.0 upstream license. Exact A02 limestone-only source pilot.
// Not called by any game; accepts baseline driver mip bytes, alters only G in levels 2..5.
const fnv32=a=>{let h=2166136261;for(let x of a)h=Math.imul(h^x,16777619);return h>>>0};
export function prefilterLimestoneMipChain({role,size,normalRGBA,ormMips,normalScale}){
 if(role!=='limestone'||size!==768||normalScale!==.78)throw Error('only exact A02 limestone source contract admitted');
 if(!(normalRGBA instanceof Uint8Array)||normalRGBA.length!==size*size*4||!Array.isArray(ormMips)||ormMips.length!==10)throw Error('invalid source maps');
 const levels=[2,3,4,5],copy=[];
 for(let l=0;l<ormMips.length;l++){let s=Math.max(1,size>>l),a=ormMips[l];if(!(a instanceof Uint8Array)||a.length!==s*s*4)throw Error('invalid driver mip '+l);copy.push(a.slice())}
 // Exact recorded R10 source FNV compatibility guard; SHA256 is separately verified in receipt.
 if(fnv32(normalRGBA)!==2872288||fnv32(copy[0])!==3574936474)throw Error('R10 source identity mismatch');
 // Accumulate normalized source tangent normals directly into level2 blocks; then combine
 // each 2x2 block exactly into the next level. No full-resolution temporary normal array.
 let side=size/4,sum=new Float64Array(side*side*3);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*size+x,q=((y>>2)*side+(x>>2))*3;
  let a=(normalRGBA[i*4]/127.5-1)*normalScale,b=(normalRGBA[i*4+1]/127.5-1)*normalScale,c=normalRGBA[i*4+2]/127.5-1,n=Math.hypot(a,b,c);
  if(n<=1e-9)throw Error('invalid tangent normal');sum[q]+=a/n;sum[q+1]+=b/n;sum[q+2]+=c/n;
 }
 let changes=0,peakSumBytes=sum.byteLength;
 for(let l of levels){let f=1<<l,s=size/f,a=copy[l];if(!Number.isInteger(s)||s!==side)throw Error('nonintegral footprint');
  for(let i=0;i<s*s;i++){let q=i*3,r=Math.min(1,Math.max(1e-10,Math.hypot(sum[q],sum[q+1],sum[q+2])/(f*f))),v=r<1-1e-12?.25*(1-r*r)/(3*r-r*r*r):0,add=Math.min(2*v,.2*.2);
   // Use the validated direct equation for this exact high-roughness limestone role only.
   let k=4*i+1,source=a[k]/255,filtered=Math.min(1,Math.sqrt(source*source+add)),u=Math.round(filtered*255);if(u!==a[k])changes++;a[k]=u;
  }
  if(l<levels.at(-1)){if(s%2)throw Error('nonintegral block reduction');let ns=s/2,next=new Float64Array(ns*ns*3);peakSumBytes=Math.max(peakSumBytes,sum.byteLength+next.byteLength);
   for(let y=0;y<s;y++)for(let x=0;x<s;x++){let q=(y*s+x)*3,t=((y>>1)*ns+(x>>1))*3;next[t]+=sum[q];next[t+1]+=sum[q+1];next[t+2]+=sum[q+2]}sum=next;side=ns;
  }
 }
 return {mips:copy,changedRoughnessMipTexels:changes,peakTemporaryAccumulatorBytes:peakSumBytes,scope:'A02 limestone 768 dry-only levels2..5; no runtime use or other roles authorized'};
}
