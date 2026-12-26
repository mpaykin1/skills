const {m14nPlan,m14nDepth,m14nMeshArrays}=require('./panel-geometry.js'),assert=require('assert'),fs=require('fs');
let plans=0,checks=0,triangles=0,edges=0,minVolume=Infinity,minBorder=Infinity,maxDent=0,maxTh=0,minFastenerBorder=Infinity,minMount=Infinity,maxMount=-Infinity;
function sub(a,b){return a.map((v,i)=>v-b[i]);}function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}function dot(a,b){return a.reduce((n,v,i)=>n+v*b[i],0)}
for(let i=0;i<5;i++)for(let k=0;k<32;k++)for(let side of [-1,1])for(let j=0;j<24;j++){
 let bay=2.+j*.235,lower=2.2+j*.1,q=m14nPlan(i,k,side,bay,lower,side*(4+i*.32),-k*bay,1,-1000),a=m14nMeshArrays(q);plans++;assert(a.tri===32 && a.p.length===288&&a.uv.length===192);let es=new Map(),volume=0;
 for(let t=0;t<a.tri;t++){let p=[0,1,2].map(k=>a.p.slice(t*9+k*3,t*9+k*3+3)),uv=[0,1,2].map(k=>a.uv.slice(t*6+k*2,t*6+k*2+2)),n=cross(sub(p[1],p[0]),sub(p[2],p[0]));assert(Math.hypot(...n)>1e-8);let area=(uv[1][0]-uv[0][0])*(uv[2][1]-uv[0][1])-(uv[1][1]-uv[0][1])*(uv[2][0]-uv[0][0]);assert(Math.abs(area)>1e-8);
 volume+=dot(p[0],cross(p[1],p[2]))/6;for(let k=0;k<3;k++){let v=p[k].map(x=>x.toFixed(8)).join(','),w=p[(k+1)%3].map(x=>x.toFixed(8)).join(','),key=[v,w].sort().join('|'),sg=v<w?1:-1,r=es.get(key)||[0,0];r[0]++;r[1]+=sg;es.set(key,r);}
 assert(a.uv.slice(t*6,t*6+6).every(x=>x>=-1e-8&&x<=1+1e-8));triangles++;checks+=3;}
 assert(volume>0);minVolume=Math.min(minVolume,volume);for(let e of es.values()){assert(e[0]===2&&e[1]===0);edges++;}
 for(let [u,v] of q.ring){let border=Math.min(v+q.cy,lower-v-q.cy,bay*.5-.12-Math.abs(q.cz-q.z+u));assert(border>.15);minBorder=Math.min(minBorder,border);assert(Math.abs(m14nDepth(q,u,v)-q.th)<1e-9);checks+=2;}
 for(let b of q.bolts){let dist=Infinity;for(let k=0;k<q.ring.length;k++){let [x,y]=q.ring[k],[u,v]=q.ring[(k+1)%q.ring.length],dx=u-x,dy=v-y;dist=Math.min(dist,(dx*(b.v-y)-dy*(b.u-x))/Math.hypot(dx,dy));}assert(dist>b.r*1.34);minFastenerBorder=Math.min(minFastenerBorder,dist-b.r*1.34);
 let d=m14nDepth(q,b.u,b.v);assert(d>=q.th-q.dent&&d<=q.th);for(let a=0;a<16;a++){let theta=a*Math.PI/8,s=m14nDepth(q,b.u+b.r*1.34*Math.cos(theta),b.v+b.r*1.34*Math.sin(theta)),embed=s-d+.0016;minMount=Math.min(minMount,embed);maxMount=Math.max(maxMount,embed);checks++;}}
 maxDent=Math.max(maxDent,q.dent);maxTh=Math.max(maxTh,q.th);assert(Math.abs(m14nDepth(q,0,0)-(q.th-q.dent))<1e-9);
}
let invalid=0;for(let args of [[NaN,1,1,3,3,4,0,2,-10],[8,1,1,3,3,4,0,2,-10],[0,1,0,3,3,4,0,2,-10],[0,1,1,1,3,4,0,2,-10],[0,1,1,3,1,4,0,2,-10],[0,1,1,3,3,4,0,-10,2]]){assert.throws(()=>m14nPlan(...args));invalid++;}
let q={plans,checks,triangles,manifoldEdges:edges,invalid,minVolume,minBorder,minFastenerBorder,maxDent,maxTh,minMount,maxMount};fs.writeFileSync('math.json',JSON.stringify(q,null,2));console.log(q)
