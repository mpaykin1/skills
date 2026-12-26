'use strict';
// Source-derived paired wood + aerial-root deformation. No substitute meshes.
// Horizontal map is injective for each fixed y; y and ground anchor preserved.
function config(seed,family){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('seed');
 const families={spire:{spread:[.73,.88],twist:[-.17,.17],lean:[-.085,.085]},vault:{spread:[1.12,1.27],twist:[-.25,.25],lean:[-.075,.075]},wind:{spread:[.87,1.08],twist:[.18,.33],lean:[.13,.19]}};
 const f=families[family];if(!f)throw Error('family');
 let x=seed>>>0;const rand=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const sample=a=>a[0]+(a[1]-a[0])*rand(),a=rand()*2*Math.PI;
 let lean=sample(f.lean),angle=sample(f.twist);
 return Object.freeze({family,seed,sx:sample(f.spread),sz:sample(f.spread),theta:angle,dx:lean*Math.cos(a),dz:lean*Math.sin(a)});
}
function transform(p,pivot,H,c){
 if(!p||p.length%3||!pivot||pivot.length!==2||!pivot.every(Number.isFinite)||!Number.isFinite(H)||H<=0)throw Error('source');
 if(!c||![c.sx,c.sz,c.theta,c.dx,c.dz].every(Number.isFinite)||Math.min(c.sx,c.sz)<.65||Math.max(c.sx,c.sz)>1.35||Math.abs(c.theta)>.4||Math.hypot(c.dx,c.dz)>.22)throw Error('unsafe map');
 const out=new Float32Array(p.length);
 for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];if(![x,y,z].every(Number.isFinite))throw Error('source NaN');
   if(y<=.18){out[i]=x;out[i+1]=y;out[i+2]=z;continue;}
   const u=Math.max(0,Math.min(1,(y-.18)/Math.max(.01,H-.18))),w=u*u*(3-2*u),k=Math.cos(c.theta*w),s=Math.sin(c.theta*w),a=(x-pivot[0])*(1+(c.sx-1)*w),b=(z-pivot[1])*(1+(c.sz-1)*w);
   out[i]=pivot[0]+a*k-b*s+H*c.dx*w;out[i+1]=y;out[i+2]=pivot[1]+a*s+b*k+H*c.dz*w;
 }
 return out;
}
function atlasIndices(ind,n){if(!Number.isInteger(n)||n<0)throw Error('count');let max=0;for(const i of ind){if(!Number.isInteger(i)||i<0||i>=n)throw Error('index');max=Math.max(max,i)}const a=max<=65535?new Uint16Array(ind):new Uint32Array(ind);for(let i=0;i<a.length;i++)if(a[i]!==ind[i])throw Error('loss');return a;}
function detLower(c){return Math.min(1,c.sx)*Math.min(1,c.sz)}
module.exports={config,transform,atlasIndices,detLower};
