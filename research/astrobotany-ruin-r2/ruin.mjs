import {Rng} from './src/core/rng.js';
import {climbSurface} from './src/climb-surface.js';
import {creep} from './climb-path.mjs';
import {habit} from './climb-family.mjs';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((q,x,i)=>q+x*b[i],0);
function prism(poly,z0,z1,color){let V=[...poly.map(p=>[...p,z0]),...poly.map(p=>[...p,z1])],n=poly.length,center=V[0].map((_,k)=>V.reduce((s,p)=>s+p[k],0)/V.length),I=[];
 const tri=(a,b,c)=>{let q=cross(sub(V[b],V[a]),sub(V[c],V[a]));if(dot(q,sub(V[a],center))<0)I.push(a,c,b);else I.push(a,b,c)};
 for(let i=1;i<n-1;i++){tri(0,i,i+1);tri(n,n+i,n+i+1)}for(let i=0;i<n;i++){let j=(i+1)%n;tri(i,j,j+n);tri(i,j+n,i+n)}
 return {position:Float32Array.from(V.flat()),index:Uint32Array.from(I),color};
}
export function ruin(seed=17){
 let r=new Rng('meta-ruin-stone:'+seed),blocks=[];
 const block=(x,y,w,h,depth)=>{let a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,bevel=Math.min(w,h)*r.range(.045,.10),poly=[[a+bevel,c],[b-bevel,c+r.range(0,.012)],[b,d-bevel],[b-bevel,d],[a+bevel,d+r.range(-.012,.012)],[a,c+bevel]];blocks.push(prism(poly,-depth*.5+r.range(-.012,.012),depth*.5+r.range(-.012,.012),r.range(.8,1.2)))};
 for(let k=0;k<5;k++)for(let side of [-1,1]){let x=side*1.13+(k%2?.025:-.025),y=.155+k*.30;block(x,y,.54+r.range(-.025,.025),.292,.56+r.range(-.035,.035))}
 // Nine closed faceted voussoir stones, asymmetrically damaged outer arch.
 for(let i=0;i<9;i++){let a=i/9*Math.PI+.011,b=(i+1)/9*Math.PI-.012,inner=.86,outer=1.40-(i===4?.04:0)+r.range(-.025,.025),cy=1.48;let point=(r,t)=>[Math.cos(t)*r,cy+Math.sin(t)*r];blocks.push(prism([point(inner,a),point(outer,a),point(outer,(a+b)/2),point(outer,b),point(inner,b)],-.275,.275,r.range(.85,1.25)))}
 // Broken annex to the left and low wall to the right, different height pattern.
 for(let k=0;k<5;k++){let count=k<2?2:1;for(let j=0;j<count;j++)block(-1.74-j*.52+(k%2?.065:0),.145+k*.29,.50,.282,.48)}
 for(let k=0;k<3;k++)for(let j=0;j<2-(k===2?1:0);j++)block(1.72+j*.49+(k%2?.05:0),.145+k*.29,.47,.28,.45);
 // Two loose masonry remnants ground-level; placed away from root feet.
 block(-.36,.123,.39,.22,.35);block(2.28,.13,.42,.25,.38);
 const S=climbSurface(blocks),rawInside=S.inside,boxes=blocks.map(b=>{let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<b.position.length;i++){let k=i%3;lo[k]=Math.min(lo[k],b.position[i]);hi[k]=Math.max(hi[k],b.position[i])}return {lo,hi}});S.canBeInside=(p,m=0)=>boxes.some(({lo,hi})=>p[0]>=lo[0]-m&&p[0]<=hi[0]+m&&p[1]>=lo[1]-m&&p[1]<=hi[1]+m&&p[2]>=lo[2]-m&&p[2]<=hi[2]+m);S.inside=p=>S.canBeInside(p)&&rawInside(p);return {blocks,S,height:2.9};
}
export const configs=[{name:'ruinvine',familySeed:17,foot:[-1.24,.035,.43],height:3.15,spread:2.22},{name:'skyvine',familySeed:27,foot:[1.19,.035,.45],height:3.25,spread:2.18},{name:'wallvine',familySeed:83,foot:[-2.18,.035,.41],height:2.35,spread:1.65}];
export function growVines(seed=17){let w=ruin(seed),all=[];for(let c of configs){let H=habit(c.name,c.familySeed,c.height,c.spread),r=new Rng(`climb:${c.name}:${c.familySeed}:${seed}`),at={foot:c.foot,normal:[0,0,1],height:c.height,spread:c.spread};let stems=creep(w.S,H,r.fork('creep'),at)??creep(w.S,H,r.fork('again'),{...at,off:3})??creep(w.S,H,r.fork('last'),{...at,off:7});if(!stems)throw Error(c.name+' failed to hold');all.push({...c,H,stems,rng:r.fork('dress')})}return {...w,seed,vines:all}}
