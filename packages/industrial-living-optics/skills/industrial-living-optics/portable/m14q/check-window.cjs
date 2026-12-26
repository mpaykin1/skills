const assert=require('assert'),fs=require('fs'),{m14qPlan,m14qProfileArrays,m14qCurtainArrays}=require('./window-geometry.js');
let plans=0,profiles=0,curtains=0,triangles=0,edges=0,checks=0,minVolume=Infinity,minGlassGap=Infinity,minCurtainGap=Infinity,minFrameContact=Infinity,maxFrameContact=0,invalid=0;
function sub(a,b){return a.map((v,i)=>v-b[i]);}function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}function dot(a,b){return a.reduce((n,v,i)=>n+v*b[i],0)}
function actual(a,closed){let map=new Map(),volume=0;for(let t=0;t<a.tri;t++){let p=[0,1,2].map(k=>a.p.slice(t*9+k*3,t*9+k*3+3)),uv=[0,1,2].map(k=>a.uv.slice(t*6+k*2,t*6+k*2+2));assert(Math.hypot(...cross(sub(p[1],p[0]),sub(p[2],p[0])))>1e-9);let area=(uv[1][0]-uv[0][0])*(uv[2][1]-uv[0][1])-(uv[1][1]-uv[0][1])*(uv[2][0]-uv[0][0]);assert(Math.abs(area)>1e-8);checks+=2;volume+=dot(p[0],cross(p[1],p[2]))/6;if(closed)for(let k=0;k<3;k++){let u=p[k].map(x=>x.toFixed(8)).join(','),v=p[(k+1)%3].map(x=>x.toFixed(8)).join(','),key=[u,v].sort().join('|'),s=u<v?1:-1,e=map.get(key)||[0,0];e[0]++;e[1]+=s;map.set(key,e);}}
 if(closed){assert(volume>0);minVolume=Math.min(minVolume,volume);for(let e of map.values()){assert(e[0]===2&&e[1]===0);edges++;}}triangles+=a.tri;}
for(let building=0;building<5;building++)for(let row=0;row<10;row++)for(let col=0;col<2;col++)for(let style=0;style<5;style++)for(let state=0;state<6;state++){
 let w=.93+(row%5)*.61,h=1.40+(building%3)*.17,q=m14qPlan(w,h,550+building,row,col,state,style);plans++;let glass=q.parts.find(x=>x.mat.startsWith('glass'));assert(glass&&glass.z1<q.front&&glass.z0>q.back);minGlassGap=Math.min(minGlassGap,q.front-glass.z1);
 for(let r of q.parts){let a=m14qProfileArrays(r);actual(a,true);profiles++;if(r.name.includes('откос')){let axis=r.name.includes('боковой')?0:1,limit=axis===0?q.ax:q.ay,M=Math.max(...a.p.filter((_,j)=>j%3===axis).map(Math.abs)),err=Math.abs(M-limit);minFrameContact=Math.min(minFrameContact,err);maxFrameContact=Math.max(maxFrameContact,err);assert(err<1e-8);}
 assert(a.p.every(Number.isFinite));
 }
 for(let c of q.curtains){let a=m14qCurtainArrays(c);actual(a,false);curtains++;let z=a.p.filter((_,i)=>i%3===2),gap=glass.z0-Math.max(...z);minCurtainGap=Math.min(minCurtainGap,gap);assert(gap>.015&&Math.min(...z)>q.back);}
}
for(let x of [[NaN,1,550,0,0,1,1],[.1,1,550,0,0,1,1],[1,.1,550,0,0,1,1],[1,1,550,0.5,0,1,1],[1,1,550,0,0,7,1],[1,1,550,0,0,1,8]]){assert.throws(()=>m14qPlan(...x));invalid++;}
let q={plans,profiles,curtains,triangles,manifoldEdges:edges,checks,invalid,minVolume,minGlassGap,minCurtainGap,minFrameContact,maxFrameContact};fs.writeFileSync('math.json',JSON.stringify(q,null,2));console.log(q)
