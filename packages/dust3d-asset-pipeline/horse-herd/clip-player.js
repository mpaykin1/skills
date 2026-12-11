// The actual glTF animation channels, exact key times and bind transforms are embedded separately.
const clips=RIG_SOURCE.clips, rigNodes=RIG_SOURCE.nodes;
for(const clip of Object.values(clips)){
  clip.times=clip.times.map(s=>dec(s,Float32Array));
  clip.channels=clip.channels.map(([node,path,mode,timeIndex,s])=>({node,path,mode,t:clip.times[timeIndex],v:dec(s,Float32Array),size:path==='rotation'?4:3}));
}
const lerpRig=(a,b,t)=>a+(b-a)*t;
function quatNorm(q){let l=Math.hypot(...q)||1;return q.map(v=>v/l)}
function quatMix(a,b,t){let d=a.reduce((s,x,i)=>s+x*b[i],0);if(d<0){b=b.map(x=>-x);d=-d}d=Math.min(1,d);if(d>.9995)return quatNorm(a.map((x,i)=>lerpRig(x,b[i],t)));let th=Math.acos(d),s=Math.sin(th);return a.map((x,i)=>(x*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/s)}
function sampleChannel(c,t){const n=c.t.length,k=c.size,v=c.v;let lo=0,hi=n-1;while(lo<hi){let mid=(lo+hi+1)>>1;if(c.t[mid]<=t)lo=mid;else hi=mid-1}let a=lo,b=Math.min(n-1,a+1),dt=c.t[b]-c.t[a],u=dt>0?Math.max(0,Math.min(1,(t-c.t[a])/dt)):0;let cubic=c.mode==='CUBICSPLINE';const key=(i,part=1)=>Array.from(v.subarray((cubic?i*3+part:i)*k,(cubic?i*3+part:i)*k+k));let x=key(a),y=key(b);if(a===b||c.mode==='STEP')return x;if(cubic){let o=key(a,2),j=key(b,0),u2=u*u,u3=u2*u;let r=x.map((p,i)=>(2*u3-3*u2+1)*p+(u3-2*u2+u)*dt*o[i]+(-2*u3+3*u2)*y[i]+(u3-u2)*dt*j[i]);return c.path==='rotation'?quatNorm(r):r}return c.path==='rotation'?quatMix(x,y,u):x.map((p,i)=>lerpRig(p,y[i],u))}
function localPose(name,t){const clip=clips[name],out=rigNodes.map(n=>({t:n.t,r:n.r,s:n.s,m:n.m}));for(const c of clip.channels){const key={translation:'t',rotation:'r',scale:'s'}[c.path];if(key)out[c.node][key]=sampleChannel(c,t)}return out}
function trs(p){if(p.m)return p.m;let [x,y,z,w]=p.r,[a,b,c]=p.s,[tx,ty,tz]=p.t;return [(1-2*y*y-2*z*z)*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*x*x-2*z*z)*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*x*x-2*y*y)*c,0,tx,ty,tz,1]}
function rigWorld(pose){let ws=[];function get(i){if(ws[i])return ws[i];let l=trs(pose[i]),parent=rigNodes[i].parent;return ws[i]=parent<0?l:mul(get(parent),l)}for(let i=0;i<rigNodes.length;i++)get(i);return ws}
const rigUse={Gallop:0,Jump:0},rigNames=Object.fromEntries(RIG_SOURCE.parts.map(p=>[p[2],p]));
function rigMatrix(key,m,s,x,z,dy,col){let b=M[key],o=b.used*20;if(o>=b.data.length)return;b.used++;for(let j=0;j<12;j++)b.data[o+j]=m[j]*s;b.data[o+12]=m[12]*s+x;b.data[o+13]=m[13]*s+dy;b.data[o+14]=m[14]*s+z;b.data[o+15]=1;b.data.set([...col,1],o+16)}
function horse(h,t,idx){
 const s=h.s,x=h.x+.13*Math.sin(t*.7+idx),z=h.z,distance=mod(travel+z+SPAN/2,SPACING)-SPAN/2,flight=distance<=SPAN/2,jt=clamp((distance+SPAN/2)/SPEED,0,FLIGHT),u=jt/FLIGHT,phase=mod((travel+z)/3.75+h.phase,1);
 const gp=localPose('Gallop',phase*clips.Gallop.duration);let pose=gp;
 if(flight){const jp=localPose('Jump',u*clips.Jump.duration),f=clamp(Math.min(u,1-u)/.105,0,1),w=f*f*(3-2*f);pose=gp.map((p,i)=>({t:p.t.map((a,k)=>mix(a,jp[i].t[k],w)),r:quatMix(p.r,jp[i].r,w),s:p.s.map((a,k)=>mix(a,jp[i].s[k],w)),m:p.m}));rigUse.Jump++}else rigUse.Gallop++;
 const world=rigWorld(pose),bodyPart=rigNames.body,body=mul(world[bodyPart[0]],bodyPart[3]);
 // The clip has its own vertical displacement. Set the body's world height to the single physical trajectory; never add a second lift.
 const lift=flight?GRAV*.5*jt*(FLIGHT-jt):0,dy=flight?1.34*s+lift-body[13]*s:0;
 put('shadow',x,.015,z,.68*s,1,1.32*s,0,0,0,[.04,.037,.025],4);
 if(!flight)for(let j=0;j<5;j++){let age=mod(phase*2+j*.213,1),dx=Math.sin(idx*12.4+j*5.13)*(.25+age*.35);put('dust',x+dx,.09+age*.23,z-.55-age*1.5,.045+age*.075,.035+age*.065,.07+age*.11,0,j,0,[.58,.45,.27],5)}
 let head;
 for(const [i,key,name,bind] of RIG_SOURCE.parts){let m=mul(world[i],bind),col=key==='hair'?h.m:key==='hoof'?dark:key==='shin'&&(idx===1||idx===6||idx===0&&name.includes('R'))?white:h.c;rigMatrix(key,m,s,x,z,dy,col);if(name==='head')head=m}
 // Preserve eye, nostril and blaze accents, attached to the actual animated head.
 if(head){const point=(a,b,c)=>[x+s*(head[0]*a+head[4]*b+head[8]*c+head[12]),dy+s*(head[1]*a+head[5]*b+head[9]*c+head[13]),z+s*(head[2]*a+head[6]*b+head[10]*c+head[14])];for(let side of [-1,1]){put('crown',...point(side*.93,.26,.025),.028*s,.038*s,.039*s,0,0,0,eyeC);put('crown',...point(side*.52,-.52,.79),.035*s,.026*s,.042*s,0,0,0,dark)}if(idx%3===0){let m=head.slice();m[0]*=.22;m[1]*=.22;m[2]*=.22;m[4]*=.6;m[5]*=.6;m[6]*=.6;m[8]*=.16;m[9]*=.16;m[10]*=.16;for(let k=0;k<3;k++)m[12+k]+=head[8+k]*.56;rigMatrix('hair',m,s,x,z,dy,white)}}
}
