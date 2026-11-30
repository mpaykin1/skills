// Native independent helper: no third-party runtime dependency.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(...x)=>x.every(Number.isFinite);
// 2D two-link analytic IK. bend = +1/-1; maxFlex in radians from straight.
export function twoBoneIK(root,target,l1,l2,{bend=1,maxFlex=Math.PI,minFlex=0}={}){
 if(!finite(root.x,root.y,target.x,target.y,l1,l2,bend,maxFlex,minFlex)||l1<=0||l2<=0||minFlex<0||maxFlex>Math.PI||maxFlex<minFlex)throw new RangeError('Invalid IK input');
 const dx=target.x-root.x,dy=target.y-root.y,d=Math.hypot(dx,dy),a=d>1e-9?Math.atan2(dy,dx):0;
 const dist=f=>Math.sqrt(Math.max(0,l1*l1+l2*l2+2*l1*l2*Math.cos(f)));
 const near=dist(maxFlex),far=dist(minFlex),r=clamp(d,near,far),sign=bend<0?-1:1;
 const flex=Math.acos(clamp((r*r-l1*l1-l2*l2)/(2*l1*l2),-1,1));
 const shoulder=r<1e-9?a-sign*Math.PI/2:a-Math.atan2(sign*l2*Math.sin(flex),l1+l2*Math.cos(flex));
 const elbow=shoulder+sign*flex;
 const joint={x:root.x+l1*Math.cos(shoulder),y:root.y+l1*Math.sin(shoulder)};
 const end={x:joint.x+l2*Math.cos(elbow),y:joint.y+l2*Math.sin(elbow)};
 return {joint,end,shoulder,elbow,flex,reachable:Math.hypot(end.x-target.x,end.y-target.y)<1e-6};
}
// Analytic critically damped step for fixed target over dt (seconds).
export function damp(value,velocity,target,omega,dt){
 if(!finite(value,velocity,target,omega,dt)||omega<=0||dt<0)throw new RangeError('Invalid spring input');
 const x=value-target,k=velocity+omega*x,e=Math.exp(-omega*dt);
 return {value:target+(x+k*dt)*e,velocity:(velocity-omega*k*dt)*e};
}
// Relative free acceleration in rotating local coordinates (2D radians, SI).
export function localAcceleration({gravity,capsuleAcceleration,angle,omega=0,alpha=0,position={x:0,y:0},velocity={x:0,y:0}}){
 const x=gravity.x-capsuleAcceleration.x,y=gravity.y-capsuleAcceleration.y,c=Math.cos(angle),s=Math.sin(angle);
 return {x:c*x+s*y+omega*omega*position.x+alpha*position.y+2*omega*velocity.y,y:-s*x+c*y+omega*omega*position.y-alpha*position.x-2*omega*velocity.x};
}
