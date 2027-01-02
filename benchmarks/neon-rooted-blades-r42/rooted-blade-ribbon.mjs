// Original source-neutral procedural rooted grass blade recipe. Source ray/height callbacks are mandatory.
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(finite);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export const indices=Object.freeze([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);
export function planBlade(c,j,ground,blocked){
 if(!c||!Array.isArray(c.ends)||c.ends.length!==2||!c.ends.every(vec)||!vec(c.upper)||![c.height,c.phase,c.angle,c.color].every(finite)||c.height<=0||Math.abs(c.upper[1])>1e-9||!Number.isInteger(j)||j<0||j>3||typeof ground!=='function'||typeof blocked!=='function')throw Error('invalid rooted card or callbacks');
 const side=c.ends[1].map((v,i)=>v-c.ends[0][i]);if(Math.hypot(...side)<1e-5)throw Error('degenerate source support');
 const seed=.5+.5*Math.sin(c.phase*13.79+c.angle*17.31+j*9.387),seed2=.5+.5*Math.sin(c.phase*6.731-c.angle*9.14+j*11.79);
 const center=(j+.5)/4+(seed-.5)*.075,width=.077+.048*seed2,height=.58+.42*seed,curve=(seed2-.5)*.19,roots=[];
 for(const t of [center-width*.5,center+width*.5]){
  const p=lerp(c.ends[0],c.ends[1],t),y=ground(p);
  if(!finite(y)||Math.abs(p[1]-.006-y)>.022)return null;
  roots.push([p[0],y+.006,p[2]]);
 }
 const pos=[],uv=[],wind=[],levels=[0,.36,.72,1],profile=[1,.72,.36,0],tint=c.color*(.81+.29*seed2),base=lerp(...roots,.5);
 for(let k=0;k<levels.length;k++){
  const t=levels[k],h=t*height,offset=curve*t*t*width+.008*(seed-.5)*Math.sin(t*Math.PI);
  const q=base.map((v,i)=>v+c.upper[i]*h*h+side[i]*offset);q[1]+=c.height*h;
  if(k===0){pos.push(...roots[0],...roots[1]);uv.push(0,0,1,0);wind.push(0,0);continue}
  if(k===3){pos.push(...q);uv.push(.5,1);wind.push(h);continue}
  const w=width*profile[k]*.5;
  for(const z of [-1,1]){pos.push(...q.map((v,i)=>v+side[i]*w*z));uv.push(z<0?0:1,t);wind.push(h)}
 }
 for(const edge of [0,1,-1]){
  const points=[];
  for(let k=0;k<4;k++){
   if(k===3){points.push(pos.slice(18,21));continue}
   const i=k*6;points.push(edge===-1?lerp(pos.slice(i,i+3),pos.slice(i+3,i+6),.5):pos.slice(i+edge*3,i+edge*3+3));
  }
  for(let k=0;k<3;k++){
   const a=points[k].slice(),b=points[k+1];if(k===0)a[1]+=.012;
   const d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<1e-5||blocked(a,d.map(v=>v/len),len))return null;
  }
 }
 return {pos,uv,wind,tint,indices,rootSpan:[center-width*.5,center+width*.5]};
}
