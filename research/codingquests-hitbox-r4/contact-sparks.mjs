// Copyright 2026 CodingQuests (MIT source impact.gd parameters). Original META fixed-tick adapter.
// An actual hit contact and strike vector are required; no gameplay force or global clock ownership.
export class ContactSparks {
 static COUNT=14; static CAP=224; static HZ=120; static LIFE=60;
 constructor(){this.tick=0;this.last=-1;this.on=true;this.reducedMotion=false;this.particles=[];}
 fraction(id,i,lane){let v=(id%65521+(i+1)*193+lane*991)%65521;v=(v*25173+13849)%65521;return ((v*25173+13849)%65521)/65521}
 emit(id,contact,dir){
  if(!this.on||this.reducedMotion||!Number.isSafeInteger(id)||id<0||id<=this.last||!Array.isArray(contact)||contact.length!==2||!Array.isArray(dir)||dir.length!==2||![...contact,...dir].every(Number.isFinite)||this.particles.length+14>224)return false;
  const l=Math.hypot(...dir);if(l<.0001||!Number.isFinite(l)||l>1e15||contact.some(x=>Math.abs(x)>1e7))return false;
  const ux=dir[0]/l,uy=dir[1]/l;this.last=id;
  for(let i=0;i<14;i++){let a=-.62+1.24*this.fraction(id,i,1),speed=90+190*this.fraction(id,i,2),s=Math.sin(a),c=Math.cos(a);
   this.particles.push({p:contact.slice(),v:[(ux*c-uy*s)*speed,(ux*s+uy*c)*speed],d:120+140*this.fraction(id,i,3),size:1.5+2*this.fraction(id,i,4),born:this.tick,id})}
  return true;
 }
 advance(tick){
  if(!Number.isSafeInteger(tick)||tick<this.tick)return false;
  if(!this.on||this.reducedMotion||tick-this.tick>=60)this.particles=[];
  else for(let t=this.tick+1;t<=tick;t++){const next=[];for(let p of this.particles){if(t-p.born>=60)continue;let x=p.v[0],y=p.v[1]+260/120,l=Math.hypot(x,y),dv=p.d/120,scale=l>dv?(l-dv)/l:0;p.v=[x*scale,y*scale];p.p[0]+=p.v[0]/120;p.p[1]+=p.v[1]/120;next.push(p)}this.particles=next}
  this.tick=tick;return true;
 }
 setEnabled(v){this.on=!!v;if(!this.on)this.particles=[];}
 reset(tick=0){if(!Number.isSafeInteger(tick)||tick<0)throw RangeError('tick');this.tick=tick;this.last=-1;this.particles=[]}
 snapshot(){return this.particles.map(p=>({...p,p:p.p.slice(),v:p.v.slice()}))}
 // Rendering host converts these world-space line endpoints to local/camera space.
 streaks(){return !this.on||this.reducedMotion?[]:this.particles.map(p=>{let a=Math.min(1,(this.tick-p.born)/60);return {head:p.p.slice(),tail:[p.p[0]-p.v[0]*.026,p.p[1]-p.v[1]*.026],width:p.size,rgba:[1-.22*a,.96-.64*a,.75-.60*a,1-a]}})}
}
