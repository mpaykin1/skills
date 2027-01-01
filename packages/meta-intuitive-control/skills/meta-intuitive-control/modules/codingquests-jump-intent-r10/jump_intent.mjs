// Original bounded jump intent, inspired by MIT CodingQuests/godot-platformer-controller.
// Host supplies actual previous physics contact, trusted input edges and current velocity.
// This module never changes an engine clock, position, collision mask, wall or dash controller.
export class JumpIntent {
 constructor(){
  this.s={nextTick:0,lastGround:-1,bufferTick:-1,bufferReleased:false,launchTick:-1,sawAir:false,ownsRise:false,cutDone:false};
 }
 snapshot(){return {...this.s};}
 step(v){
  const s=this.s;
  if(!v||typeof v!=='object'||!Number.isInteger(v.tick)||v.tick!==s.nextTick||v.tick<0||v.tick>=2147483647||
      !['floor','press','release','blocked','external'].every(k=>typeof v[k]==='boolean')||typeof v.vy!=='number'||!Number.isFinite(v.vy)||Math.abs(v.vy)>1e6)
   return {accepted:false,kind:'none',velocityY:null,reason:'invalid_or_stale_tick'};
  const t=v.tick;s.nextTick++;
  // A consumed launch cannot refill from stale floor contact while still rising.
  if(s.launchTick>=0){
   if(!v.floor)s.sawAir=true;
   else if(s.sawAir||(t>s.launchTick&&v.vy>=0)){
    s.launchTick=-1;s.sawAir=false;s.ownsRise=false;s.cutDone=false;
   }
  }
  if(v.floor&&s.launchTick<0)s.lastGround=t;
  if(v.blocked||v.external||v.vy>=0)s.ownsRise=false;
  // Timers age even during dash/other overrides. Every press is a trusted edge, not held input.
  if(v.press){s.bufferTick=t;s.bufferReleased=v.release;}
  else if(v.release&&s.bufferTick>=0)s.bufferReleased=true;
  if(s.bufferTick>=0&&t-s.bufferTick>6){s.bufferTick=-1;s.bufferReleased=false;}
  if(!v.blocked&&!v.external&&s.bufferTick>=0&&s.launchTick<0&&s.lastGround>=0&&t-s.lastGround<=6){
    const short=s.bufferReleased;s.bufferTick=-1;s.bufferReleased=false;s.lastGround=-1;s.launchTick=t;s.sawAir=false;s.ownsRise=true;s.cutDone=short;
    return {accepted:true,kind:'jump',velocityY:short?-300*.45:-300,reason:short?'buffered_short_jump':(v.floor?'ground':'coyote')};
  }
  if(!v.blocked&&!v.external&&v.release&&s.ownsRise&&!s.cutDone&&v.vy<0){
   s.cutDone=true;return {accepted:true,kind:'cut',velocityY:v.vy*.45,reason:'owned_rise'};
  }
  return {accepted:true,kind:'none',velocityY:null,reason:'no_jump_intent'};
 }
}
