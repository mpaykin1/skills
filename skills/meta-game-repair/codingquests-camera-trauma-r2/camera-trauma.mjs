// CodingQuests godot-game-feel-lab MIT architecture: squared trauma, smooth noise,
// directional kick; JavaScript adaptation uses deterministic cubic value noise,
// not an exact FastNoiseLite output port. Separate presentation clock.
function smoothNoise(t,channel,seed){
 const i=Math.floor(t),f=t-i,w=f*f*(3-2*f);
 const h=k=>{let x=(k+Math.imul(channel+1,0x9e3779b1)+seed)|0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967295*2-1;};
 return h(i)*(1-w)+h(i+1)*w;
}
export class CameraTrauma {
 constructor(seed=515){if(!Number.isSafeInteger(seed))throw new TypeError("seed");this.seed=seed;this.time=0;this.trauma=0;this.kick=[0,0];this.reducedMotion=false;this.seen=new Set();}
 hit(id,direction,strength=.42){
  if(!Number.isSafeInteger(id)||id<0||this.seen.has(id)||!Array.isArray(direction)||direction.length!==2||!direction.every(Number.isFinite)||!Number.isFinite(strength)||strength<=0)return false;
  this.seen.add(id);if(this.seen.size>128)this.seen.delete(this.seen.values().next().value);
  let s=Math.min(1,strength);this.trauma=Math.min(1,this.trauma+s);let l=Math.hypot(...direction);if(l>0){this.kick=this.kick.map((x,i)=>x+direction[i]/l*11*Math.min(1,s/.42));let d=Math.hypot(...this.kick);if(d>11)this.kick=this.kick.map(x=>11*x/d);}return true;
 }
 step(realDelta){if(!Number.isFinite(realDelta)||realDelta<0)return false;this.time+=realDelta;this.trauma=Math.max(0,this.trauma-1.5*realDelta);let d=Math.hypot(...this.kick);this.kick=d<=42*realDelta?[0,0]:this.kick.map(x=>x*(d-42*realDelta)/d);return true}
 sample(){if(this.reducedMotion||(!this.trauma&&!Math.hypot(...this.kick)))return{offset:[0,0],roll:0};let m=this.trauma*this.trauma,t=this.time*24;return {offset:[smoothNoise(t,0,this.seed)*13*m+this.kick[0],smoothNoise(t,1,this.seed)*13*m+this.kick[1]],roll:smoothNoise(t,2,this.seed)*.046*m};}
 // Host supplies a fresh tracked base per frame. Do not feed the previous shaken pose back.
 compose(baseOffset,baseRoll){if(!Array.isArray(baseOffset)||baseOffset.length!==2||!baseOffset.every(Number.isFinite)||!Number.isFinite(baseRoll))throw new TypeError('base pose');const d=this.sample();return{offset:baseOffset.map((v,i)=>v+d.offset[i]),roll:baseRoll+d.roll};}
}
