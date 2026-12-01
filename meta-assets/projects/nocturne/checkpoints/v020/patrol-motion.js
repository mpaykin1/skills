// v0.20: projected stride from motion15.py (yaw -1.26), root movement owns gait phase.
const patrolStride = {walk:.72*.64*Math.sin(1.26),run:1.12*.64*Math.sin(1.26),panic:1.12*.64*Math.sin(1.26)};
const patrolAccel=2.7;
function updatePatrol(dt,t,pa){
 const a=patrol,rr=patrolRoof,cap=captureRoof(t)===rr;
 const support=roofAt(a.x,a.z),inside=cap&&beamContains(t,pa,a,.7);
 const mode=s=>{if(a.state!==s){a.state=s;a.since=t}};
 const approach=(v,target,delta)=>v+clamp(target-v,-delta,delta);
 const advance=()=>{const before=a.x;a.x=clamp(a.x+a.vx*dt,rr.x-.85,rr.x+.85);if(Math.abs(a.x-before-a.vx*dt)>1e-7)a.vx=0;return Math.abs(a.x-before)};
 if(inside){a.wasAir=true;mode('capture');a.vx=approach(a.vx,0,patrolAccel*dt);advance();a.vy=clamp(a.vy+((pa[1]-1.40-a.y)*2.2-a.vy*2.6)*dt,-1.3,1.1);a.y+=a.vy*dt;if(a.y<=support){a.y=support;a.vy=Math.max(0,a.vy)}return}
 if(a.y>support+.002||a.wasAir){mode('fall');a.vx=approach(a.vx,0,patrolAccel*dt);advance();a.vy-=7.8*dt;a.y+=a.vy*dt;if(a.y<=roofAt(a.x,a.z)){a.y=roofAt(a.x,a.z);a.vy=0;a.wasAir=false;a.vx=0;mode('land15');a.turnAt=t+.4}return}
 a.y=support;a.vy=0;
 const q=t%48,hold=(cap&&q>2&&q<14)||(a.state==='land15'&&t-a.since<.4),threat=hitState.until>t||blasts.some(b=>Math.hypot(b.p[0]-a.x,b.p[2]-a.z)<7&&t-b.at<3);
 if(a.turnPending&&Math.abs(a.vx)<.005){a.vx=0;if(t>=a.turnAt&&!hold){a.dir*=-1;a.turnPending=false}else{if(a.state!=='land15')mode('idle');return}}
 const remain=Math.max(0,a.dir>0?rr.x+.85-a.x:a.x-(rr.x-.85));
 // Reserve one simulation step before the boundary; brake before reversing, never flip a moving pose.
 const safeSpeed=Math.max(0,Math.sqrt(2*patrolAccel*remain)-patrolAccel*dt);
 const pace=threat?patrolStride.run/.6:patrolStride.walk;
 const target=hold||t<a.turnAt||a.turnPending?0:a.dir*Math.min(pace,safeSpeed);
 a.vx=approach(a.vx,target,patrolAccel*dt);
 const distance=advance();
 if(remain<.012&&!hold){a.turnPending=true;a.turnAt=t+.20;}
 if(distance>1e-7){
   const prevMode=a.state,locomotion=prevMode==='walk'||prevMode==='run'||prevMode==='panic';
   let wanted=threat?(prevMode==='panic'&&t-a.since<.6||!locomotion||prevMode==='walk'?'panic':'run'):'walk';
   // Commit pace changes at the next half-stride contact, not an arbitrary wall-clock frame.
   const previousPhase=a.phase,nextPhase=previousPhase+distance/patrolStride[locomotion?prevMode:wanted];
   const crossed=Math.floor(nextPhase*2)!==Math.floor(previousPhase*2);
   if(!locomotion||crossed)mode(wanted);
   a.phase=nextPhase;
 }else if(a.state!=='land15'||t-a.since>=.4){mode('idle')}
}
