// Independent local-time moving obstacle helpers used by the scoped route.
// Envelope is intentionally conservative while moving: the actor can enter only at a safe stopped phase.
export function lift(tick,period,travel){
 if(!Number.isSafeInteger(tick)||tick<0||!Number.isSafeInteger(period)||period<1||!Number.isFinite(travel)||travel<0)throw Error('invalid cycle');
 return travel*(.5-.5*Math.cos((tick%period)/period*2*Math.PI));
}
export function inside(x,z,s,r,clearance=.015){
 return Math.abs(x-s.x)<s.thickness*.5+r+clearance&&z>s.z0-r&&z<s.z1+r;
}
export function clear(tick,baseY,footY,s,bodyHeight=1.66){
 return baseY+lift(tick,s.period,s.travel)>footY+bodyHeight;
}
export function canEnter({enabled,restored,x,z,y,tick,rate,baseY,s,r,bodyHeight}){
 return !enabled||!restored||!inside(x,z,s,r)||(rate===0&&clear(tick,baseY,y,s,bodyHeight));
}
export function canResume({enabled,restored,x,z,rate,nextRate,s,r}){
 return !enabled||!restored||rate!==0||nextRate===0||!inside(x,z,s,r);
}
