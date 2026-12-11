// Dust3D v5: reusable ES module API extracted from the v4 scene.

// math
export function norm(a){let l=Math.hypot(...a)||1;return a.map(x=>x/l)}
export function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
export function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
export function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
export function look(eye,t){let z=norm(eye.map((v,i)=>v-t[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
export function proj(f,a,n=.1,far=130){let s=1/Math.tan(f/2);return new Float32Array([s/a,0,0,0,0,s,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
export const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>((x%n)+n)%n;

// camera
export function directorCamera(w,h,az,options={}){let a=w/h,portrait=a<.8,dist=portrait?(options.portraitDistance??26):(options.landscapeDistance??13.5);let eye=[Math.sin(az)*dist,portrait?6.6:4.6,Math.cos(az)*dist-1.5];let target=[0,portrait?1.85:1.45,-1.3];let vp=mul(proj((portrait?61:51)*Math.PI/180,a),look(eye,target));return {eye,vp,portrait};}

// random
export function seededRandom(seed=19){function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}function r(a,b){return a+(b-a)*rnd()}return {rnd,r};}

// environment-meshes
export function buildEnvironmentMeshes(mesh,r){const M={};function crown(){let v=[],i=[],n=12,m=7;for(let y=0;y<=m;y++){let p=Math.PI*y/m;for(let x=0;x<n;x++){let a=2*Math.PI*x/n,k=r(.83,1.17);v.push(Math.sin(p)*Math.cos(a)*k,Math.cos(p)*k,Math.sin(p)*Math.sin(a)*k)}}for(let y=0;y<m;y++)for(let x=0;x<n;x++){let a=y*n+x,b=y*n+(x+1)%n,c=a+n,d=b+n;i.push(a,b,c,b,d,c)}return mesh(new Float32Array(v),new Uint16Array(i))}M.crown=crown();M.dust=crown();M.ground=mesh(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1]),new Uint16Array([0,2,1,0,3,2]));M.shadow=mesh(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1]),new Uint16Array([0,2,1,0,3,2]));M.leaf=mesh(new Float32Array([0,0,-1,-.55,.05,0,0,.2,1,.55,.05,0,0,.25,0]),new Uint16Array([0,4,1,1,4,2,2,4,3,3,4,0]));M.grass=mesh(new Float32Array([-.08,0,0,.08,0,0,.12,.65,.12,0,1,.25,-.03,.6,.1]),new Uint16Array([0,1,2,0,2,4,4,2,3]));
return M;}

// forest-population
export function createForestPopulation({r,palette,treeCount=96,debrisCount=800,leafCount=70}){const {leafA,leafB,leafC,leafD,bark}=palette;let trees=[],debris=[];for(let i=0;i<treeCount;i++){let side=i%2?1:-1;trees.push({x:side*r(5.4,18),z:r(0,112),h:r(6.5,11),w:r(.19,.43),rot:r(-.1,.1),c:[leafA,leafB,leafC,leafD][i%4],phase:r(0,TAU)})}for(let i=0;i<debrisCount;i++){let x=r(-18,18);debris.push({x,z:r(0,112),a:r(0,TAU),s:r(.06,.24),c:[leafA,leafB,leafD,bark][i%4],type:Math.abs(x)>4.5&&i%3!==0?'grass':'leaf'})}let floating=Array.from({length:leafCount},(_,i)=>({x:r(-9,9),y:r(.6,7),z:r(0,50),a:r(0,TAU),s:r(.055,.13),c:[leafA,leafB,leafD][i%3]}));
return {trees,debris,floating};}

// formation
export function createFormation(layout,{color,phaseStep=.217}={}){return layout.map((h,i)=>({...h,c:color?color(h.c):h.c,m:color?color(h.m):h.m,phase:i*phaseStep}));}
export function formationPosition(h,t,idx,amplitude=.13){return {x:h.x+amplitude*Math.sin(t*.7+idx),z:h.z};}

// obstacles
export function periodicJump({travel,z,speed,spacing,flightTime,gravity,stride,phaseOffset}){const span=speed*flightTime,distance=mod(travel+z+span/2,spacing)-span/2,flight=distance<=span/2,jt=clamp((distance+span/2)/speed,0,flightTime),u=jt/flightTime,phase=mod((travel+z)/stride+phaseOffset,1),lift=flight?gravity*.5*jt*(flightTime-jt):0;return {distance,flight,jt,u,phase,lift};}
export function obstaclePositions(travel,spacing,{near=-29,far=68}={}){let base=Math.floor((travel-30)/spacing),out=[];for(let j=base;j<base+7;j++){let z=j*spacing-travel;if(z>=near&&z<=far)out.push({j,z});}return out;}
export function emitFallenBranches({travel,spacing,segment,put,bark,bark2,grassC}){for(const {j,z} of obstaclePositions(travel,spacing)){segment('trunk',[-4.55,.27,z],[4.55,.27,z],.23,.22,bark2);segment('branch',[-4.1,.31,z],[-5.3,.78,z-.45],.11,.12,bark);segment('branch',[3.75,.30,z],[5.4,.85,z+.6],.12,.10,bark);for(let k=0;k<10;k++){let x=-4+k*.85;put('leaf',x,.49,z+.03,.18,.04,.14,0,k,0,grassC)}}}

// forest
export function emitForest({t,travel,trees,debris,put,segment,palette,period=112,rightOffset=26}){const {bark,bark2,grassC}=palette;put('ground',0,-.035,13,45,1,70,0,0,0,[.28,.23,.13],3);for(let tr of trees){let z=mod(tr.z-travel,period)-35;if(z<-29||z>73)continue;let x=tr.x>0?tr.x+rightOffset:tr.x,h=tr.h,w=tr.w;put('trunk',x,h*.48,z,w,h*.52,w,0,tr.phase,tr.rot,bark2);for(let k=0;k<3;k++){let a=tr.phase+k*TAU/3,dx=Math.cos(a),dz=Math.sin(a);segment('branch',[x+dx*2.1,h*.91,z+dz*2.1],[x,h*.57,z],w*.55,w*.55,bark);put('crown',x+dx*1.8,h*.90,z+dz*1.8,2.1,1.35,2.0,0,a,0,tr.c,2);put('crown',x+dx*.7,h*1.04,z+dz*.7,1.7,1.4,1.65,0,a,0,tr.c,2)}if(z<30){for(let k=0;k<3;k++){let a=tr.phase+k*TAU/3;segment('branch',[x,.3,z],[x+Math.cos(a)*.75,.025,z+Math.sin(a)*.75],w*.53,w*.48,bark2)}}}for(let d of debris){let z=mod(d.z-travel,period)-35;if(z>49||z<-23)continue;let y=d.type==='grass'?0:.026;put(d.type,d.x,y,z,d.s,d.type==='grass'?d.s*2.7:.04,d.s,0,d.a,0,d.type==='grass'?grassC:d.c,d.type==='grass'?2:1)}}

// particles
export function emitLeaves({floating,t,travel,put}){for(let a of floating){let x=a.x+Math.sin(t*.65+a.a)*1.5,y=mod(a.y-t*.27,7)+.3,z=mod(a.z-travel*.63,50)-17;put('leaf',x,y,z,a.s,a.s*.35,a.s,Math.sin(t+a.a),t*.7+a.a,t*.8,a.c)}}
export function emitHoofDust({put,flight,phase,idx,x,z,count=5}){if(!flight)for(let j=0;j<count;j++){let age=mod(phase*2+j*.213,1),dx=Math.sin(idx*12.4+j*5.13)*(.25+age*.35);put('dust',x+dx,.09+age*.23,z-.55-age*1.5,.045+age*.075,.035+age*.065,.07+age*.11,0,j,0,[.58,.45,.27],5)}}

// rig-player
export function createRigPlayer(RIG_SOURCE,dec){const clips=structuredClone(RIG_SOURCE.clips), rigNodes=RIG_SOURCE.nodes;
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
return {clips,localPose,rigWorld,quatMix};}

// actor
export function createHorseActor({RIG_SOURCE,clips,localPose,rigWorld,quatMix,M,put,palette,SPEED,SPACING,FLIGHT,GRAV}){const {dark,white,eyeC}=palette;const rigUse={Gallop:0,Jump:0},rigNames=Object.fromEntries(RIG_SOURCE.parts.map(p=>[p[2],p]));
function rigMatrix(key,m,s,x,z,dy,col){let b=M[key],o=b.used*20;if(o>=b.data.length)return;b.used++;for(let j=0;j<12;j++)b.data[o+j]=m[j]*s;b.data[o+12]=m[12]*s+x;b.data[o+13]=m[13]*s+dy;b.data[o+14]=m[14]*s+z;b.data[o+15]=1;b.data.set([...col,1],o+16)}
function horse(h,t,idx,travel){
 const s=h.s,{x,z}=formationPosition(h,t,idx),{flight,jt,u,phase,lift}=periodicJump({travel,z,speed:SPEED,spacing:SPACING,flightTime:FLIGHT,gravity:GRAV,stride:3.75,phaseOffset:h.phase});
 const gp=localPose('Gallop',phase*clips.Gallop.duration);let pose=gp;
 if(flight){const jp=localPose('Jump',u*clips.Jump.duration),f=clamp(Math.min(u,1-u)/.105,0,1),w=f*f*(3-2*f);pose=gp.map((p,i)=>({t:p.t.map((a,k)=>mix(a,jp[i].t[k],w)),r:quatMix(p.r,jp[i].r,w),s:p.s.map((a,k)=>mix(a,jp[i].s[k],w)),m:p.m}));rigUse.Jump++}else rigUse.Gallop++;
 const world=rigWorld(pose),bodyPart=rigNames.body,body=mul(world[bodyPart[0]],bodyPart[3]);
 // The clip has its own vertical displacement. Set the body's world height to the single physical trajectory; never add a second lift.
 const dy=flight?1.34*s+lift-body[13]*s:0;
 put('shadow',x,.015,z,.68*s,1,1.32*s,0,0,0,[.04,.037,.025],4);
 emitHoofDust({put,flight,phase,idx,x,z});
 let head;
 for(const [i,key,name,bind] of RIG_SOURCE.parts){let m=mul(world[i],bind),col=key==='hair'?h.m:key==='hoof'?dark:key==='shin'&&(idx===1||idx===6||idx===0&&name.includes('R'))?white:h.c;rigMatrix(key,m,s,x,z,dy,col);if(name==='head')head=m}
 // Preserve eye, nostril and blaze accents, attached to the actual animated head.
 if(head){const point=(a,b,c)=>[x+s*(head[0]*a+head[4]*b+head[8]*c+head[12]),dy+s*(head[1]*a+head[5]*b+head[9]*c+head[13]),z+s*(head[2]*a+head[6]*b+head[10]*c+head[14])];for(let side of [-1,1]){put('crown',...point(side*.93,.26,.025),.028*s,.038*s,.039*s,0,0,0,eyeC);put('crown',...point(side*.52,-.52,.79),.035*s,.026*s,.042*s,0,0,0,dark)}if(idx%3===0){let m=head.slice();m[0]*=.22;m[1]*=.22;m[2]*=.22;m[4]*=.6;m[5]*=.6;m[6]*=.6;m[8]*=.16;m[9]*=.16;m[10]*=.16;for(let k=0;k<3;k++)m[12+k]+=head[8+k]*.56;rigMatrix('hair',m,s,x,z,dy,white)}}
}
return {horse,rigUse};}

// cpu-renderer
export function renderCPU({ctx,M,vp,eye,w,h,sim,travel,atlasWind}){
 let grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#899477');grad.addColorStop(.42,'#9da083');grad.addColorStop(.46,'#62523a');grad.addColorStop(1,'#35291c');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 let tris=[];let light=norm([-.65,.8,.35]);let W=w/2,H=h/2;
 const project=(x,y,z)=>{let k=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(k<.15)return null;return [W+(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])*W/k,H-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])*H/k,k]};
 // Ground strips cover the perspective floor without a giant near-plane-crossing polygon.
 for(let z=-28;z<70;z+=3){for(let x=-24;x<24;x+=4){let q=[project(x,-.04,z),project(x+4,-.04,z),project(x+4,-.04,z+3),project(x,-.04,z+3)];if(q.some(a=>!a))continue;let fog=clamp(q.reduce((a,b)=>a+b[2],0)/4*.019,0,.85),trail=Math.abs(x+2)<4.1,noise=.98+.025*Math.sin(x*4.1+z*2.6+travel*.5),base=trail?[83,66,40]:[47,61,32],col=base.map((a,k)=>Math.round(mix(a*noise,[125,135,94][k],fog)));tris.push([q.reduce((a,b)=>a+b[2],0)/4,q,`rgb(${col.join(',')})`]);}}
 for(let [key,b] of Object.entries(M)){if(key==='ground')continue;let v=b.v,ix=b.ix,n=b.n;if(!v)continue;for(let j=0;j<b.used;j++){let o=j*20,A=b.data,tx=A[o+12],ty=A[o+13],tz=A[o+14],p=project(tx,ty,tz);if(!p||p[2]>55||p[0]<-w*.7||p[0]>w*1.7||p[1]<-h*.8||p[1]>h*1.8)continue;if((key==='grass'||key==='leaf')&&p[2]>20)continue;if(key==='crown'&&p[2]>30&&j%2)continue;if(key==='dust'){let rr=clamp(180/p[2]*A[o],1,7);let q=Array.from({length:8},(_,i)=>[p[0]+Math.cos(i*TAU/8)*rr,p[1]+Math.sin(i*TAU/8)*rr*.7,p[2]]);tris.push([p[2],q,'rgba(174,143,94,.22)']);continue;}if(key==='shadow'){let q=Array.from({length:16},(_,i)=>project(tx+Math.cos(i*TAU/16)*A[o],ty,tz+Math.sin(i*TAU/16)*A[o+10]));if(q.every(Boolean))tris.push([p[2]-.06,q,'rgba(20,16,9,.27)']);continue;}
 let pp=new Array(v.length/3),wi=A[o+19]===2?atlasWind(tx,tz+mod(travel,10000),sim):null;for(let k=0;k<v.length;k+=3){let x=v[k],y=v[k+1],z=v[k+2],a=wi?clamp(y,0,1)**2*.86/.68:0;pp[k/3]=project(A[o]*x+A[o+4]*y+A[o+8]*z+tx+(wi?wi[0]*a:0),A[o+1]*x+A[o+5]*y+A[o+9]*z+ty,A[o+2]*x+A[o+6]*y+A[o+10]*z+tz+(wi?wi[1]*a:0));}
 let scale=[Math.hypot(A[o],A[o+1],A[o+2])**2,Math.hypot(A[o+4],A[o+5],A[o+6])**2,Math.hypot(A[o+8],A[o+9],A[o+10])**2],fog=1-Math.exp(-p[2]*.023-p[2]*p[2]*.00023),col=[A[o+16],A[o+17],A[o+18]];
 for(let k=0;k<ix.length;k+=3){let ia=ix[k],ib=ix[k+1],ic=ix[k+2],a=pp[ia],b=pp[ib],c=pp[ic];if(!a||!b||!c)continue;let area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(area>-.07)continue;if(Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>w||Math.max(a[1],b[1],c[1])<0||Math.min(a[1],b[1],c[1])>h)continue;
 let nx=(n[ia*3]+n[ib*3]+n[ic*3])/scale[0],ny=(n[ia*3+1]+n[ib*3+1]+n[ic*3+1])/scale[1],nz=(n[ia*3+2]+n[ib*3+2]+n[ic*3+2])/scale[2],nn=norm([A[o]*nx+A[o+4]*ny+A[o+8]*nz,A[o+1]*nx+A[o+5]*ny+A[o+9]*nz,A[o+2]*nx+A[o+6]*ny+A[o+10]*nz]),l=Math.max(0,dot(nn,light)),cc=col.map((x,i)=>Math.round(255*clamp(mix(x*(.62+l*[.8,.66,.39][i]),[.49,.53,.37][i],fog),0,1)));tris.push([(a[2]+b[2]+c[2])/3,[a,b,c],`rgb(${cc.join(',')})`]);}
 }}
 tris.sort((a,b)=>b[0]-a[0]);for(let tr of tris){let q=tr[1];ctx.fillStyle=tr[2];ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);for(let k=1;k<q.length;k++)ctx.lineTo(q[k][0],q[k][1]);ctx.closePath();ctx.fill();}
 let vg=ctx.createRadialGradient(w*.48,h*.48,Math.min(w,h)*.25,w*.5,h*.55,Math.max(w,h)*.74);vg.addColorStop(0,'rgba(14,15,8,0)');vg.addColorStop(1,'rgba(14,15,8,.36)');ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
}

// gpu-materials
export function createGPUProgram(G,fail){const V=`#version 300 es
precision highp float; layout(location=0)in vec3 p; layout(location=1)in vec3 n; layout(location=2)in vec4 m0;layout(location=3)in vec4 m1;layout(location=4)in vec4 m2;layout(location=5)in vec4 m3;layout(location=6)in vec4 color;
uniform mat4 vp;uniform float time,travel;out vec3 w,N,local,localN;out vec4 col;
float raHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float raNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),
    mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// xz wind displacement (unit amplitude); z = gust for material lighting.
vec3 raWind(vec2 worldXZ, float seconds, vec2 direction, float scale, float speed) {
  vec2 dir=direction/max(length(direction),0.0001);
  vec2 p=worldXZ*max(scale,0.0001)-dir*seconds*speed;
  float n=0.5*(raNoise(p)+raNoise(p*2.0+vec2(17.3,9.1)));
  float g=smoothstep(0.15,0.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// world-space displacement, anchored root, h normalized to original geometry.
vec3 raBend(vec3 p, vec3 wind, float h, float amplitude, float stiffness) {
  h=clamp(h,0.0,1.0);
  vec2 d=wind.xy*amplitude*h*h/max(stiffness,0.1);
  return p+vec3(d.x,0.0,d.y);
}
void main(){mat4 m=mat4(m0,m1,m2,m3);vec3 q=p;vec4 a=m*vec4(q,1.);if(color.a>1.5&&color.a<2.5){float h=clamp(p.y,0.,1.);vec3 wi=raWind(m3.xz+vec2(0.,travel),time,vec2(1.,.38),.23,.65);a.xyz=raBend(a.xyz,wi,h,.86,.68);}w=a.xyz;N=normalize(mat3(m)* (n/vec3(dot(m0.xyz,m0.xyz),dot(m1.xyz,m1.xyz),dot(m2.xyz,m2.xyz))));local=p;localN=n;col=color;gl_Position=vp*a;}`;
const F=`#version 300 es
precision highp float;in vec3 w,N,local,localN;in vec4 col;uniform vec3 eye;uniform float travel,time;uniform sampler2D windGlyphs;out vec4 frag;
float raHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float raNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),
    mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// xz wind displacement (unit amplitude); z = gust for material lighting.
vec3 raWind(vec2 worldXZ, float seconds, vec2 direction, float scale, float speed) {
  vec2 dir=direction/max(length(direction),0.0001);
  vec2 p=worldXZ*max(scale,0.0001)-dir*seconds*speed;
  float n=0.5*(raNoise(p)+raNoise(p*2.0+vec2(17.3,9.1)));
  float g=smoothstep(0.15,0.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// world-space displacement, anchored root, h normalized to original geometry.
vec3 raBend(vec3 p, vec3 wind, float h, float amplitude, float stiffness) {
  h=clamp(h,0.0,1.0);
  vec2 d=wind.xy*amplitude*h*h/max(stiffness,0.1);
  return p+vec3(d.x,0.0,d.y);
}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 n=normalize(N),light=normalize(vec3(-.65,.8,.35));float l=max(0.,dot(n,light));float rim=pow(1.-abs(dot(n,normalize(eye-w))),3.);vec3 c=col.rgb;float f=col.a;
if(f>2.5&&f<3.5){vec2 xy=vec2(w.x,w.z+travel);float v=noise(xy*.8)*.6+noise(xy*5.)*.28+hash(floor(xy*23.))*.12;float trail=1.-smoothstep(3.7,5.8,abs(w.x));c=mix(vec3(.105,.17,.085),vec3(.31,.235,.125),trail)*(.7+v*.8);float mott=noise(xy*1.4);c*=.78+.38*mott;}
else if(f>3.5&&f<4.5){frag=vec4(c,clamp(1.-length(local.xz),0.,1.)*.36);return;}
else if(f>4.5){frag=vec4(c,.25*max(0.,1.-length(local)));return;}
else{float grain=noise(vec2(local.x*11.+local.z*9.,local.y*19.));c*=.88+.24*grain;}
// Atlas surface glyph projection: local normal and coordinates on protected moving parts.
vec3 pp=f>2.5?vec3(w.x,w.y,w.z+travel):local;vec3 nn=f>2.5?n:normalize(localN);vec2 uv=abs(nn.y)>.6?pp.xz:abs(nn.x)>abs(nn.z)?pp.zy:pp.xy;float D=length(eye-w);float cell=max(.045,D*.004);vec2 grid=uv/cell;float r=raHash(floor(grid));float glyph=f>1.5&&f<2.5?(r>.65?13.:r>.35?9.:12.):(r>.65?8.:r>.35?3.:2.);vec2 st=fract(grid);float ink=texture(windGlyphs,vec2((glyph+st.x)/16.,1.-st.y)).r;float footprint=max(length(dFdx(grid)),length(dFdy(grid)));c*=mix(.84+.37*ink,1.,smoothstep(.7,1.5,footprint));
float canopy=.76+.24*noise(vec2(w.x*.55,(w.z+travel)*.37));c*=vec3(.60,.65,.60)+l*vec3(.80,.66,.39)*canopy;c+=rim*vec3(.08,.09,.045);float dist=length(eye-w);float fog=1.-exp(-dist*.025-dist*dist*.00023);vec3 haze=vec3(.49,.53,.37);frag=vec4(mix(c,haze,clamp(fog,0.,.96)),1.);}`;
function shader(type,s){let a=G.createShader(type);G.shaderSource(a,s);G.compileShader(a);if(!G.getShaderParameter(a,G.COMPILE_STATUS))fail(G.getShaderInfoLog(a));return a}
let prog;const U={};if(G){prog=G.createProgram();G.attachShader(prog,shader(G.VERTEX_SHADER,V));G.attachShader(prog,shader(G.FRAGMENT_SHADER,F));G.linkProgram(prog);if(!G.getProgramParameter(prog,G.LINK_STATUS))fail(G.getProgramInfoLog(prog));G.useProgram(prog);
for(let k of ['vp','time','eye','travel','windGlyphs'])U[k]=G.getUniformLocation(prog,k);
const windGlyph=document.createElement('canvas');windGlyph.width=512;windGlyph.height=48;let wg=windGlyph.getContext('2d');wg.fillStyle='black';wg.fillRect(0,0,512,48);wg.fillStyle='white';wg.font='bold 38px monospace';wg.textAlign='center';wg.textBaseline='middle';[...' .:-~=+*#|/,;v%o'].slice(0,16).forEach((s,i)=>wg.fillText(s,i*32+16,24));
const tex=G.createTexture();G.activeTexture(G.TEXTURE2);G.bindTexture(G.TEXTURE_2D,tex);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,windGlyph);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);G.uniform1i(U.windGlyphs,2);}
return {prog,U};}

// hybrid
export function createHybridRouter(){// Semantic subset of Atlas motion-router; explicit per-instance roles.
const profiles={grass:['bend'],foliage:['bend'],branch:['bend'],leaf:['fall','tumble'],dust:['advection']};
const excluded=new Set(['character','dryWood','ground','collider','ui']);
function routeObject(obj){let roles=[obj.role,obj.materialRole,...(obj.tags||[])];if(obj.protected||roles.some(r=>excluded.has(r)))return {effects:[],status:'excluded'};let effects=[...new Set(roles.flatMap(r=>profiles[r]||[]))];return {effects,status:effects.length?'adapter-required':'unassigned'}}
const roleFor=(key,f)=>({id:key,role:f===2?(key==='grass'?'grass':'foliage'):key==='ground'?'ground':key==='trunk'||key==='branch'?'dryWood':key==='leaf'?'leaf':key==='dust'?'dust':'character',protected:f!==2&&!['ground','trunk','branch','leaf','dust'].includes(key),physicsDriven:false});
const routes={};
function atlasRoute(key,f){let id=key+':'+f;if(!routes[id])routes[id]=routeObject(roleFor(key,f));return routes[id].effects.includes('bend')?2:f===2?1:f;}
// CPU parity implementation of the Atlas field (same anchored quadratic height envelope).
function atlasHash(x,y){let q=[x,y,x].map(v=>v*.1031-Math.floor(v*.1031));let d=q[0]*(q[1]+33.33)+q[1]*(q[2]+33.33)+q[2]*(q[0]+33.33);q=q.map(v=>v+d);let h=(q[0]+q[1])*q[2];return h-Math.floor(h)}
function atlasNoise(x,y){let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(atlasHash(i,j),atlasHash(i+1,j),a),mix(atlasHash(i,j+1),atlasHash(i+1,j+1),a),b)}
function atlasWind(x,z,t){let dx=1/Math.hypot(1,.38),dz=.38*dx,u=x*.23-dx*t*.65,v=z*.23-dz*t*.65,n=.5*(atlasNoise(u,v)+atlasNoise(u*2+17.3,v*2+9.1)),g=clamp((n-.15)/.8,0,1);g=g*g*(3-2*g);g*=g;return [dx*n*g,dz*n*g,g]}

return {atlasRoute,atlasWind,routes,routeObject};}

// mesh-runtime
export function createMeshRuntime({G,CPU,SOURCE,MeshoptDecoder}){function dec(s,T){let a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return new T(b.buffer)}
function mesh(v,ix){const n=new Float32Array(v.length);for(let t=0;t<ix.length;t+=3){let a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(let j of [a,b,c]){n[j]+=x;n[j+1]+=y;n[j+2]+=z}}for(let j=0;j<n.length;j+=3){let l=Math.hypot(n[j],n[j+1],n[j+2])||1;n[j]/=l;n[j+1]/=l;n[j+2]/=l}if(CPU)return {v,ix,n,data:new Float32Array(20*8192),used:0};const vao=G.createVertexArray();G.bindVertexArray(vao);for(let [loc,arr] of [[0,v],[1,n]]){let b=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,b);G.bufferData(G.ARRAY_BUFFER,arr,G.STATIC_DRAW);G.enableVertexAttribArray(loc);G.vertexAttribPointer(loc,3,G.FLOAT,false,0,0)}let e=G.createBuffer();G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,e);G.bufferData(G.ELEMENT_ARRAY_BUFFER,ix,G.STATIC_DRAW);let inst=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,inst);for(let k=0;k<5;k++){G.enableVertexAttribArray(k+2);G.vertexAttribPointer(k+2,4,G.FLOAT,false,80,k*16);G.vertexAttribDivisor(k+2,1)}return {vao,inst,count:ix.length,data:new Float32Array(20*8192),used:0}}
let M={};for(let [key,src] of Object.entries(SOURCE)){let q=new Int16Array(src.n*4),ix=new Uint16Array(src.count);MeshoptDecoder.decodeVertexBuffer(new Uint8Array(q.buffer),src.n,8,dec(src.v,Uint8Array));MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ix.buffer),src.count,2,dec(src.i,Uint8Array));let v=new Float32Array(src.n*3);for(let j=0;j<src.n;j++){v[j*3]=q[j*4]/32760;v[j*3+1]=q[j*4+1]/32760;v[j*3+2]=-q[j*4+2]/32760;}for(let j=0;j<ix.length;j+=3){let a=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=a}M[key]=mesh(v,ix)}
return {dec,mesh,M};}

// instances
export function createInstanceWriter(M,atlasRoute){function put(key,x,y,z,sx,sy,sz,rx,ry,rz,c,f=1){let b=M[key],o=b.used*20;if(o>=b.data.length)return;b.used++;let a=Math.cos(rx),d=Math.sin(rx),e=Math.cos(ry),h=Math.sin(ry),j=Math.cos(rz),k=Math.sin(rz);let B=b.data;f=atlasRoute(key,f);B.set([(e*j+h*d*k)*sx,a*k*sx,(-h*j+e*d*k)*sx,0,(-e*k+h*d*j)*sy,a*j*sy,(h*k+e*d*j)*sy,0,h*a*sz,-d*sz,e*a*sz,0,x,y,z,1,c[0],c[1],c[2],f],o)}
function segment(key,A,B,wx,wz,col,f=1){let dx=A[0]-B[0],dy=A[1]-B[1],dz=A[2]-B[2],L=Math.hypot(dx,dy,dz);if(L<.001)return;let rx=Math.atan2(dz,dy),rz=-Math.asin(clamp(dx/L,-1,1)); // align y with direction (two angles)
// direct orthonormal basis instead of Euler ambiguity
let yy=[dx/L,dy/L,dz/L],ref=Math.abs(yy[0])>.9?[0,0,1]:[1,0,0],zz=norm(cross(ref,yy)),xx=cross(yy,zz),b=M[key],o=b.used++*20;if(o>=b.data.length){b.used--;return;}b.data.set([xx[0]*wx,xx[1]*wx,xx[2]*wx,0,yy[0]*L*.55,yy[1]*L*.55,yy[2]*L*.55,0,zz[0]*wz,zz[1]*wz,zz[2]*wz,0,(A[0]+B[0])*.5,(A[1]+B[1])*.5,(A[2]+B[2])*.5,1,...col,f],o)}
return {put,segment};}

// gpu-renderer
export function createGPUDraw(G,M){function draw(k){let b=M[k];if(!b.used)return;G.bindVertexArray(b.vao);G.bindBuffer(G.ARRAY_BUFFER,b.inst);G.bufferData(G.ARRAY_BUFFER,b.data.subarray(0,b.used*20),G.DYNAMIC_DRAW);G.drawElementsInstanced(G.TRIANGLES,b.count,G.UNSIGNED_SHORT,0,b.used)}
return draw;}

// clock
export function advanceClock(state,ms,speed,step=1/120){if(!state.last)state.last=ms;state.acc+=Math.min(.1,(ms-state.last)*.001);state.last=ms;while(state.acc>=step){state.sim+=step;state.travel+=speed*step;state.acc-=step;}return state;}