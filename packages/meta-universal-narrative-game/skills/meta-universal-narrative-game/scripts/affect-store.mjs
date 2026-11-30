// Generic simulated affect model. Only explicit observed signals drive state; no real consciousness claims.
const clamp=v=>Math.max(0,Math.min(1,v));
const copy=x=>JSON.parse(JSON.stringify(x));
const axes=['fear','anger','relief','grief','curiosity','tension'];
const traits=['caution','empathy','assertiveness','adaptability','restraint'];
const signalWeights={injury:{fear:.48,tension:.35,anger:.20,relief:-.35},recovery:{relief:.50,fear:-.30,tension:-.25},threat:{fear:.35,tension:.30},safety:{relief:.30,fear:-.25,tension:-.20},loss:{grief:.60,tension:.25,relief:-.30},aid_received:{relief:.35,tension:-.20},coercion:{anger:.45,fear:.25,tension:.35},discovery:{curiosity:.40},betrayal_confirmed:{anger:.45,grief:.30,tension:.30}};
const isUnit=v=>Number.isFinite(v)&&v>=0&&v<=1;
export function createAffectStore({maxActors=128}={}){
 if(!Number.isInteger(maxActors)||maxActors<1||maxActors>1024)throw Error('Invalid actor capacity');
 let run=0;const actors=new Map();
 function reset(r){if(!Number.isSafeInteger(r)||r<0||r<run)throw Error('Invalid run');if(r===run)return;run=r;actors.clear();}
 function bind({id,profile,clock}){
  if(typeof id!=='string'||!id||!Number.isFinite(clock)||clock<0||!profile||!traits.every(k=>isUnit(profile.traits?.[k]))||!axes.every(k=>isUnit(profile.baseline?.[k])))throw Error('Invalid affect profile');
  const previous=actors.get(id);if(previous){if(previous.profile.id!==profile.id)throw Error('Identity/profile conflict');return;}
  if(actors.size>=maxActors)throw Error('Actor capacity');
  actors.set(id,{id,profile:copy(profile),affect:copy(profile.baseline),clock,alive:true,lastSignal:null,lastSeq:0});
 }
 function advance(a,clock){
  if(!Number.isFinite(clock)||clock<a.clock)throw Error('Invalid simulation clock');
  const dt=clock-a.clock;a.clock=clock;
  if(!a.alive)return;
  const decay=Math.exp(-dt/(8+24*(1-a.profile.traits.adaptability)));
  for(const k of axes)a.affect[k]=clamp(a.profile.baseline[k]+(a.affect[k]-a.profile.baseline[k])*decay);
 }
 function signal({id,kind,intensity,clock,seq}){
  const a=actors.get(id);
  if(!a||!a.alive||!Object.hasOwn(signalWeights,kind)||!isUnit(intensity)||!Number.isSafeInteger(seq)||seq<=a.lastSeq)throw Error('Invalid or replayed signal');
  advance(a,clock);const t=a.profile.traits;
  const sensitivity={fear:.5+t.caution,tension:.6+t.caution*.8,anger:(.5+t.assertiveness)*(1-.45*t.restraint),relief:.65+t.empathy*.6,grief:.55+t.empathy*.8,curiosity:.55+t.adaptability*.8};
  for(const [k,v] of Object.entries(signalWeights[kind]))a.affect[k]=clamp(a.affect[k]+v*intensity*sensitivity[k]);
  a.lastSeq=seq;a.lastSignal={kind,intensity,clock,seq};
 }
 function retire(id,clock){const a=actors.get(id);if(!a)return;advance(a,clock);a.alive=false;}
 function sample(id,clock){const a=actors.get(id);if(!a)return null;advance(a,clock);return copy(a);}
 function view(){return {run,actors:[...actors.values()].map(copy)};}
 return Object.freeze({reset,bind,signal,retire,sample,view});
}
export function expressionHint(state){
 if(!state?.alive)return 'inactive';
 const a=state.affect;
 if(a.fear>.68&&a.tension>.48)return 'alarmed';
 if(a.grief>.60)return 'withdrawn';
 if(a.anger>.65)return 'agitated';
 if(a.relief>.65)return 'relieved';
 if(a.curiosity>.60)return 'attentive';
 return 'neutral';
}
