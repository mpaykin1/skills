/* Exact original b1/C0 camera math and original q.pick query, no tap/zonePick. */
window.__diagSourceRay=({cam,directWH,rawWH,p,mirror,depth24})=>{
 const [L,B,C,W]=cam,aspect=directWH[0]/directWH[1],dist=W*(aspect<.7?1.17:1),fov=Math.max(.86,Math.min(1.49,2*Math.atan(Math.tan(.86/2)/Math.min(1,aspect))));
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 let eye=[L[0]+Math.sin(C)*Math.cos(B)*dist,L[1]+Math.sin(B)*dist,L[2]-Math.cos(C)*Math.cos(B)*dist],target=L.slice();if(mirror){eye[1]*=-1;target[1]*=-1;}
 const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
 const mv=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
 const f=1/Math.tan(fov/2),near=.12,far=400,pr=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
 const vp=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){for(let k=0;k<4;k++)vp[i*4+j]+=pr[k*4+j]*mv[i*4+k];}
 const rows=Array.from({length:4},(_,g)=>Array.from({length:8},(_,d)=>d<4?vp[d*4+g]:+(d-4===g)));
 for(let m=0;m<4;m++){let g=m;for(let d=m+1;d<4;d++)Math.abs(rows[d][m])>Math.abs(rows[g][m])&&(g=d);[rows[m],rows[g]]=[rows[g],rows[m]];let w=rows[m][m];for(let d=0;d<8;d++)rows[m][d]/=w;for(let d=0;d<4;d++)if(d!==m){w=rows[d][m];for(let j=0;j<8;j++)rows[d][j]-=w*rows[m][j];}}
 const inv=new Float32Array(Array.from({length:16},(_,g)=>rows[g%4][4+(g>>2)]));
 const unproject=(a,b,c)=>{const w=[0,0,0,0],d=[a,b,c,1];for(let j=0;j<4;j++)for(let e=0;e<4;e++)w[j]+=inv[e*4+j]*d[e];return w.slice(0,3).map(v=>v/w[3]);};
 const nx=(p[0]+.5)/rawWH[0]*2-1,ny=(p[1]+.5)/rawWH[1]*2-1,ray=norm(sub(unproject(nx,ny,1),eye)),hit=__cityQA.pick(eye,ray),normal=hit?__cityQA.surfaceNormal(hit):null,world=unproject(nx,ny,depth24/16777215*2-1);
 const distGPU=Math.hypot(...sub(world,eye)),gap=hit?Math.hypot(...sub(world,hit.position)):null;
 return {eye,ray,hit,normal,world,distGPU,gap,projection:Array.from(vp),scope:'actual original mesh ray, GPU depth sampled independently; later overlay geometry not included in source ray'};
};
