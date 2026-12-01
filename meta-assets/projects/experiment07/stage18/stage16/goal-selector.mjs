// Generic bounded utility selector. Candidates are supplied by the authoritative world adapter.
const unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
const clamp=n=>Math.max(0,Math.min(1,n));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const kinds=['wait','patrol','retreat','approach','investigate','protect','assist','negotiate'];
export function selectNpcGoal({actorId,clock,hpRatio,traits,affect,candidates,previous=null,minDwell=1.5}){
 if(typeof actorId!=='string'||!actorId||!Number.isFinite(clock)||clock<0||!unit(hpRatio)||!Array.isArray(candidates)||candidates.length>64||!Number.isFinite(minDwell)||minDwell<0)throw Error('Invalid NPC context');
 for(const x of ['caution','empathy','assertiveness','restraint'])if(!unit(traits?.[x]))throw Error('Invalid traits');
 for(const x of ['fear','anger','curiosity','tension'])if(!unit(affect?.[x]))throw Error('Invalid affect');
 const seen=new Set(),scored=[];
 for(const c of candidates){
  if(!c||typeof c.id!=='string'||seen.has(c.id)||!kinds.includes(c.kind)||!unit(c.urgency)||!unit(c.risk)||!unit(c.distanceCost))throw Error('Invalid candidate');
  seen.add(c.id);
  if(c.authorized!==true||c.observed!==true)continue;
  if(c.kind!=='wait'&&(c.routeValid!==true||!vec(c.waypoint)))continue;
  if(c.relation!=null&&(!unit(c.relation.trust)||!unit(c.relation.attachment)))throw Error('Invalid relation');
  if(c.kind==='investigate'&&c.evidenceKnown!==true)continue;
  if(c.kind==='negotiate'&&c.contactAllowed!==true)continue;
  const trust=c.relation?.trust??.5,attachment=c.relation?.attachment??0;
  const bias={wait:.12,patrol:.32,retreat:.18+.5*(1-hpRatio)+.4*affect.fear,approach:.2+.25*trust+.12*attachment,investigate:.2+.38*affect.curiosity,protect:.22+.35*traits.empathy+.25*attachment,assist:.2+.35*traits.empathy+.2*trust,negotiate:.22+.3*traits.restraint+.2*trust}[c.kind];
  const score=bias+.4*c.urgency-c.risk*(.25+.55*traits.caution+.3*affect.fear)-.18*c.distanceCost;
  scored.push({id:c.id,kind:c.kind,waypoint:c.waypoint??null,score,emergency:c.kind==='retreat'&&(hpRatio<.25||affect.fear>.8)&&c.urgency>.6});
 }
 scored.sort((a,b)=>Number(b.emergency)-Number(a.emergency)||b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
 let next=scored[0]??{id:'safe_wait',kind:'wait',waypoint:null,score:0,emergency:false};
 const old=scored.find(c=>c.id===previous?.id);
 if(old&&previous&&Number.isFinite(previous.since)&&previous.since<=clock&&!next.emergency&&(clock-previous.since<minDwell||next.score-old.score<.12))next=old;
 return {...next,actorId,since:next.id===previous?.id&&Number.isFinite(previous.since)?previous.since:clock};
}
