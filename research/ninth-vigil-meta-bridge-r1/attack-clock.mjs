/** Route for an authored one-shot attack clip; not an attack or damage system.
 * The real Ninth Vigil Brain.sStrike remains the single authority for hitAt,
 * resolveAttack, cancel, stamina, cooldown and damage.
 */
export function mapAuthoredAttackTime(agent,clip){
  const {duration,startContact,endContact}=clip, state=agent.state;
  if(![duration,startContact,endContact].every(Number.isFinite)||
     !(duration>0&&startContact>0&&startContact<endContact&&endContact<duration))throw Error('Invalid authored attack contact window');
  if(!['windup','strike','recover'].includes(state)||!agent.attack)return null;
  const D=agent.stateDur,T=agent.stateT;
  if(!(D>0)||!Number.isFinite(T))throw Error('Invalid upstream attack state clock');
  const clamp=n=>Math.max(0,Math.min(1,n)),t=clamp(T/D),mix=(x,y,f)=>x+(y-x)*clamp(f);
  if(state==='windup')return mix(0,startContact,t);
  if(state==='recover')return mix(endContact,duration,t);
  const hostHit=Math.min(agent.attack.hitAt??.05,D*.6);
  if(!(hostHit>0&&hostHit<D))throw Error('Attack lacks a usable host hit marker');
  const H=(startContact+endContact)/2;
  return T<=hostHit?mix(startContact,H,T/hostHit):mix(H,endContact,(T-hostHit)/(D-hostHit));
}
