import {melee,sweep,engage,prepareKit,wears} from './combat.js'
// Simulation uses visit seconds. Menus can never queue an attack or arm a trap.
export const maxHP=48000000
export const traps=['wax','lift','spin','pit'],pets=['hound','chair','bees','valet'],spells=['moon','safe','night']
export const labels={wax:'Palace Polish',lift:'The Ascension',spin:'The Grand Tour',pit:'The Lower Ground Floor',hound:'Pudding',chair:'The Occasional Chair',bees:'Cathedral Bees',valet:'The Valet',moon:'Fall of the Lesser Moon',safe:'Sanctuary',night:'The Long Night',wave:'A small wave',first:'First Impressions',parry:'Perfect parry',ring:'Minor Reprisal',return:'The Returning Guard'}
export const thresholds=[240,165,90,30],places=['The first gate','The bridge','The ossuary','The upper gate','The final staircase']
// The identical path is used for the miniature rehearsal and the live entrance.
export const threshold={x:8.2,z:-8.2}
export const mats=[
 {x:6.97,z:-6.84,time:1,name:'Door'},
 {x:4.13,z:-3.68,time:4,name:'Midway'},
 {x:.42,z:.44,time:9,name:'Center'}
]
export function entranceAt(mat,seconds){
 const {x,z,time}=mats[mat],u=Math.max(0,Math.min(1,seconds/time))
 return {x:threshold.x+(x-threshold.x)*u,z:threshold.z+(z-threshold.z)*u}
}
// The Lair skips the spoken introduction, then uses the live path and trigger.
export const trapDelay=k=>k.curse<0?0:.227
export function matTrial(k,seconds){
 const elapsed=seconds-mats[k.mat].time
 return {at:entranceAt(k.mat,seconds),elapsed,curse:elapsed>=0?k.curse:-1,
  hit:k.trap&&elapsed>=trapDelay(k)?k.trap:null,age:elapsed-trapDelay(k)}
}
export const spellLane={left:.32,width:3.67}
export const lines=['Silent stare','Kneel.','So. The last light of the West.','Did you find the place all right?','Nine hundred years I have kept this vigil, and now, at the very hour foretold, you stand before me.']
// The speech can outlast a one-second mat. Rowan politely waits for his cue.
// The actual walk always has the speed and length shown in the lair preview.
export const greetings=[
 {clip:null,length:1.95},{clip:'kneel',length:1.71},{clip:'west',length:4.46},
 {clip:'hello',length:2.17},{clip:'vigil',length:8.86}
]
export function greetingWait(kit){
 return kit.opening?Math.max(0,greetings[kit.opening].length+.36-mats[kit.mat].time):0
}
export const choices=()=>({
 id:0,ring:-1,coat:0,call:'wave',trap:null,curse:-1,mat:1,cape:0,train:0,shoulder:0,span:0,crown:0,pose:0,opening:0,wind:0,lava:0,light:1,curtain:1,scream:0,
 ladle:0,dials:[.6,.9,.54,.48,.66,.54,.52,.7,.5,.47,.69,.5],placement:.5,wings:.38
})
export function pullRoster(saved,random=Math.random){
 const piles=saved||Array.from({length:4},()=>({stack:[],recent:[]}))
 const cast=piles.map(({stack,recent},post)=>{
  if(!stack.length){
   for(let i=0;i<16;i++)stack.splice(Math.floor(random()*(i+1)),0,i+16*post)
  }
  const index=stack.findIndex(card=>!recent.includes(card))
  const [pick]=stack.splice(index,1)
  recent.unshift(pick);recent.splice(4)
  return pick
 })
 return {piles,cast}
}
const at=(x,z)=>({x,z})
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function approach(a,b,speed){
 let d=distance(a,b)
 if(d<.003)return false
 const u=Math.min(1,speed/d)
 a.x+=(b.x-a.x)*u;a.z+=(b.z-a.z)*u
 return true
}
export const point=(x,z)=>at(x/Math.max(1,Math.hypot(x,z)/11.1),z/Math.max(1,Math.hypot(x,z)/11.1))
export class Visit{
 constructor(cast,kit=choices(),notify=()=>{}){
  this.kit=prepareKit(kit);this.heading=.47;this.counter=0;this.cast=cast;this.emit=notify
  this.mode='prep';this.elapsed=0;this.time=300;this.wins=0;this.leave=false
  this.hp=maxHP;this.player=at(-2.47,.37);this.guest=at(6.94,-3.3);this.target=at(2,.55)
  this.dummy=false;this.practicePower=null;this.training=100;this.borrow=null;this.guard=false;this.dead=null
  this.swing=null;this.action=0;this.combo=0;this.hold=null;this.moving=false;this.fake=false;this.special=null;this.affliction=-1
  this.clock=0;this.destination=null;this.throwing=false;this.attacks=0;this.approaching=false;this.cursed=false
  this.variant=Math.floor(Math.random()*4)
 }
 get weapon(){return this.borrow??this.kit.id}
 get coating(){return this.borrow==null?this.kit.coat:this.kit.oils[this.borrow]||0}
 get present(){return ['fight','death','banner','end'].includes(this.mode)}
 get stampLabel(){return this.time<=30?'Fight in':'Dismiss guards · Fight in'}
 get maxGuest(){return [80,180,380,720,1200][this.wins]}
 get opponent(){return this.dummy?this.target:this.guest}
 stamp(){
  if(this.mode!=='prep'||this.time<=10)return
  this.shortcut=this.time;this.leave=this.wins<4;this.time=10;this.emit('stamp')
 }
 setMode(mode){this.mode=mode;this.clock=0;this.emit('mode',mode)}
 clear(){
  if(this.hallPosition){
   this.player=this.hallPosition;this.heading=this.hallHeading
   this.hallPosition=null
  }
  this.dummy=false;this.practicePower=null;this.hold=null;this.borrow=null;this.guard=false;this.dead=null;this.swing=null
  this.counter=0;this.special=null;this.training=100;this.fake=false;this.destination=null;this.affliction=-1;this.combo=0
 }
 rehearse(weapon=null,power=null,health=this.training){
  if(this.mode!=='prep')return
  this.clear()
  this.hallPosition={...this.player};this.hallHeading=this.heading
  this.training=health;this.dummy=true;this.practicePower=power;this.borrow=weapon;this.affliction=this.kit.curse
  this.player=at(-2.6,.69);this.target=at(2.04,.48);this.emit('practice')
 }
 moveInput(){
  if(this.mode==='fight'&&wears(this.kit,1))this.contact('first')
 }
 holdStart(){
  if(this.mode==='prep'&&!this.dummy){this.emit('hint');return}
  if(!this.dummy&&this.mode!=='fight')return
  if(wears(this.kit,1)&&!this.dummy){this.contact('first');return}
  if(this.hold===null&&!this.swing)this.hold=this.elapsed
 }
 release(){
  if(this.hold===null)return
  const delay=this.elapsed-this.hold
  this.hold=null
  if(this.weapon<=1&&delay>.22)this.kit.dials[this.weapon]=Math.min(1,delay/1.65)
  this.act(this.weapon)
 }
 act(kind){
  if(this.mode==='prep'&&!this.dummy){this.emit('hint');return}
  if(!this.dummy&&this.mode!=='fight')return
  this.hold=null;this.fake=false
  if(this.mode==='fight'&&wears(this.kit,1)){this.contact('first');return}
  if(this.swing)return
  this.counter=0;this.guard=false;this.special=null
  if(typeof kind==='number'&&!this.dummy)this.kit.stowed=false
  let isWeapon=typeof kind==='number',n=isWeapon?this.kit.dials[kind]:.5
  let delay=isWeapon?[.41+.24*n,.399,.48,.19,.68,.55,.49,.32+.4*n,.15+.45*n,.541,.46,.29][kind]:.31
  if(kind==='moon'||kind==='night')delay=.81
  if(melee(kind))delay+=.18+Math.min(.45,distance(this.player,this.opponent)*.025)
  if(this.kit.buffs.includes('quick'))delay*=.78
  if(kind==='parry')delay=.22
  if(this.dummy){this.dead=null;this.emit('resetTarget')}
  this.destination=null
  this.swing={kind,age:0,delay,start:{...this.player},n}
  this.emit('wind',kind)
 }
 block(on){
  if(!on){if(this.counter)this.emit('unblock');this.counter=0;this.guard=false;return}
  if(this.swing||this.fake)return
  if(this.mode==='prep'){
   if(!this.dummy){this.emit('hint');return}
   this.hold=null;this.guard=true;this.counter=.84;this.dead=null;this.special=null
   this.targetStart={...this.target}
   this.emit('guard');return
  }
  if(this.mode!=='fight')return
  if(wears(this.kit,1)){this.contact('first');return}
  this.hold=null;this.guard=true;this.emit('guard')
 }
 contact(cause){
  if(this.dead||(!this.dummy&&this.mode!=='fight'))return
  if(cause===3)this.combo=Math.min(27,this.combo+1+Math.round(this.kit.dials[3]*26))
  else this.combo=0
  this.hold=null;this.counter=0;const path=this.swing?.path;this.swing=null;this.guard=false
  this.dead={cause,path,age:0,position:{...this.opponent},from:{...this.player},n:this.kit.dials[this.weapon]}
  if(!this.dummy)this.setMode('death')
  this.emit('impact',cause)
 }
 enter(){
  this.clear();this.arrivedAt=this.elapsed
  this.guest={...threshold}
  this.travel=mats[this.kit.mat].time
  this.cueDelay=greetingWait(this.kit)
  this.setMode('fight')
  this.hits=this.variant%2?[.88,2.41]:[1.14,2.15];this.attackTime=-99
  this.throwStart=4
 }
 step(dt,move={x:0,z:0}){
  this.elapsed+=dt;this.clock+=dt
  let k=this.kit,t=this.clock
  if(this.mode==='prep'){
   this.time=Math.max(0,this.time-dt)
   while(!this.leave&&this.wins<4&&this.time<=thresholds[this.wins]){
    this.wins++;this.emit('defeat',this.wins-1)
   }
   if(!this.time){this.clear();this.setMode('bell');return}
  }else if(this.mode==='bell'&&t>=1.38){this.enter();return}
  else if(this.mode==='death'&&t>=3.38){this.setMode('banner');return}
  else if(this.mode==='banner'&&t>=3.38&&this.elapsed-this.arrivedAt>=greetings[k.opening].length){this.setMode('end');return}
  if(this.mode==='banner'||this.mode==='end')return
  if(this.dead)this.dead.age+=dt
  if(this.practicePower&&this.dead?.age>2.5)this.dead=null
  const p=this.player,h=this.guest
  let d=Math.hypot(move.x,move.z)
  this.moving=false
  if((this.mode==='prep'||this.mode==='fight')&&!this.swing&&!this.fake&&!this.counter){
   if(d>0){
    this.destination=null
    const speed=k.buffs.includes("boots")?8.04:5.25
    Object.assign(p,point(p.x+dt*speed*move.x/d,p.z+dt*speed*move.z/d))
    this.moving=true
   }else if(this.destination){
    this.moving=approach(p,this.destination,dt*(k.buffs.includes("boots")?8.04:5.25))
    if(!this.moving)this.destination=null
   }
  }
  if(this.mode==='fight'){
   const walkTime=Math.max(0,t-this.cueDelay)
   this.approaching=walkTime>0&&walkTime<this.travel
   if(!this.cursed)Object.assign(h,entranceAt(k.mat,walkTime))
   if(walkTime>=this.travel&&!this.cursed){
    this.affliction=k.curse;this.cursed=true;this.emit('mat')
   }
  }
  if(this.hold!==null&&this.elapsed-this.hold>2)this.release()
  if(this.swing){
   const a=this.swing,q=this.opponent
   a.age+=dt
   if(melee(a.kind)){
    const end=engage(a.start,q,a.kind,this.affliction===0)
    let w=clamp(a.age/(a.delay*.7),0,1);w=w*w*(3-2*w)
    p.x=a.start.x+(end.x-a.start.x)*w;p.z=a.start.z+(end.z-a.start.z)*w
    a.path=sweep(a,p,q,this.affliction===1,this.affliction===0)
    if(a.path.contact){this.contact(a.kind);return}
    if(a.age>=a.delay){this.swing=null;this.emit('miss')}
   }else if(a.age>=a.delay){this.contact(a.kind);return}
  }
  if(this.counter>0){
   this.counter=Math.max(0,this.counter-dt)
   const q=this.target,dx=this.targetStart.x-p.x,dz=this.targetStart.z-p.z,dist=Math.hypot(dx,dz)||1
   const u=1-this.counter/.84
   q.x=this.targetStart.x+(p.x+2.52*dx/dist-this.targetStart.x)*u*u
   q.z=this.targetStart.z+(p.z+2.52*dz/dist-this.targetStart.z)*u*u
   if(!this.counter&&this.guard)this.contact('parry')
  }
  if(this.dummy&&!this.swing&&!this.counter&&!this.dead){
   const q=this.target,dist=distance(q,p)
   if(dist<1.97&&dist>0)Object.assign(p,point(q.x+(p.x-q.x)*1.97/dist,q.z+(p.z-q.z)*1.97/dist))
  }
  if(this.mode!=='fight'||!this.cursed)return
  const elapsed=t-this.cueDelay-this.travel
  if(k.trap){
   // Stay over the trigger while the curse takes effect.
   if(elapsed>=trapDelay(k))this.contact(k.trap)
   return
  }
  let range=distance(p,h)
  if(range>1.93&&elapsed<3.65)this.approaching=approach(h,p,dt*6.2)
  if(this.attacks<2&&elapsed>=this.hits[this.attacks]&&(range<2.66||elapsed>=3.65)&&t-this.attackTime>.65){
   this.attackTime=t;this.attacks++
   if(range<2.66){
    if(this.guard){this.contact('parry');return}
    this.hp--;this.emit('tink')
    if(wears(k,0)){this.contact('ring');return}
   }else this.emit('miss')
  }
  if(elapsed>=this.throwStart&&!this.throwing){
   this.throwing=true;this.emit('throw')
  }
  if(this.throwing){
   this.flight=elapsed-this.throwStart
   if(this.flight>=.61&&this.guard){this.contact('parry');return}
   if(this.flight>=.61&&!this.rebounded){
    this.rebounded=true;this.emit('rebound')
    if(wears(k,0)){this.hp--;this.contact('ring');return}
   }
   if(this.flight>=1.1)this.contact('return')
  }
 }
}
