// Original bounded fixed-tick dash adapter; source inspiration CodingQuests MIT.
// Host owns collision movement, external impulses and damage dispatch.
const MAX_TICK=1_000_000_000, finite=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
const integer=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const unit=(x,y)=>{const d=Math.sqrt(x*x+y*y);return d>0?[x/d,y/d]:[0,0]};
export class DashIntent {
 constructor(){this.s={tick:-1,ready:0,left:0,epoch:0,dx:1,dy:0,down:false};this.pending=null;}
 snapshot(){return {...this.s}}
 begin(e){
  if(this.pending||!e||!integer(e.tick,0,MAX_TICK-36)||e.tick!==this.s.tick+1||!finite(e.mx,-1,1)||!finite(e.my,-1,1)||!finite(e.ax,-10000,10000)||!finite(e.ay,-10000,10000)||typeof e.down!=="boolean"||typeof e.allow!=="boolean"||typeof e.override!=="boolean")return null;
  const s={...this.s};s.tick=e.tick;const rising=e.down&&!s.down;s.down=e.down;let started=false,reason="walk";
  if(e.override||!e.allow){if(s.left>0)reason=e.override?"override":"disabled";s.left=0;}
  if(!e.override&&e.allow&&s.left===0&&rising&&s.tick>=s.ready){
   let x=e.mx,y=e.my;if(Math.sqrt(x*x+y*y)<=.1){x=e.ax;y=e.ay;if(Math.sqrt(x*x+y*y)<=.01){x=1;y=0;}}
   [s.dx,s.dy]=unit(x,y);s.left=9;s.ready=s.tick+36;s.epoch++;started=true;
  }
  const dash=!e.override&&s.left>0;
  let vx=0,vy=0;
  if(dash){vx=s.dx*520;vy=s.dy*520;reason="dash"}
  else if(!e.override){let x=e.mx,y=e.my,d=Math.sqrt(x*x+y*y);if(d>1)[x,y]=unit(x,y);vx=x*180;vy=y*180}
  else if(reason==="walk")reason="override";
  const intent={tick:s.tick,epoch:s.epoch,ownsVelocity:!e.override,vx,vy,dash,started,reason};
  this.pending={s,intent};return {...intent}
 }
 commit(tick,blocked){
  if(!this.pending||!integer(tick,0,MAX_TICK)||tick!==this.pending.s.tick||typeof blocked!=="boolean")return null;
  const {s,intent}=this.pending;let protectedTick=false,reason=intent.reason;
  if(intent.dash){
   if(blocked){s.left=0;reason="wall"}
   else{protectedTick=true;s.left--;if(s.left===0)reason="expired"}
  }
  this.s=s;this.pending=null;
  return {...intent,reason,protectedTick,activeNext:s.left>0,remaining:s.left,cooldownTicks:Math.max(0,s.ready-s.tick)}
 }
 abort(tick){if(!this.pending||!integer(tick,0,MAX_TICK)||tick!==this.pending.s.tick)return false;this.pending=null;return true}
}
