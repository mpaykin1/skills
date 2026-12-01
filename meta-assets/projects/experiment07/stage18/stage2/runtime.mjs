// Stage 2: single authoritative narrative state; no physical-world writes.
import core from '../core/consciousness.mjs';
export const TRANSITIONS=Object.freeze({
 idle:{ISSUE:'order'},order:{OPEN:'deliberation'},deliberation:{SELECT:'executing'},
 executing:{CONFIRM:'confirmed',FAIL:'failed',CANCEL:'deliberation'},
 confirmed:{COMMIT:'committed'},failed:{RETRY:'deliberation'},committed:{NEXT:'idle'}
});
const copy=x=>JSON.parse(JSON.stringify(x));
const physicalKeys=['injury','healLyra','cost','armed','kill','fugitive','saved','archive','tree','shelter','revolt','terminal'];
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function expectedEffects(choice,keys){return Object.fromEntries(keys.filter(k=>Object.hasOwn(choice.effects,k)).map(k=>[k,choice.effects[k]]));}
export function npcIntent(state){
 const {lyra,command}=state.relations;
 return {lyra:state.lyraHurt?'recover':lyra>=65?'approach':lyra<=30?'withdraw':'observe',
 patrol:state.suspicion>=60||command<=30?'investigate':command>=70?'cooperate':'monitor',
 fugitive:state.flags.fugitive==='safe'?'hide':state.flags.fugitive==='detained'?'detained':'unknown'};
}
export function createRuntime({driver,dialogueFactory,steer,sessionId,saveData,campaign=core}){
 if(typeof sessionId!=='string'||!sessionId||!driver||typeof dialogueFactory!=='function'||typeof steer!=='function')throw Error('Missing runtime dependencies');
 if(driver.get()!=='idle')throw Error('Expected new actor');
 const keys=[...new Set([...physicalKeys,...(campaign.physicalKeys??[])])];
 let state=saveData===undefined?campaign.create():campaign.restore(saveData), pending=null, last=null, dialogue=null, serial=0, disposed=false;
 const guard=p=>{if(disposed||driver.get()!==p)throw Error('Invalid phase: expected '+p);};
 const send=e=>{const expected=TRANSITIONS[driver.get()]?.[e];if(!expected||driver.send(e)!==expected)throw Error('Transition rejected: '+e);};
 const view=()=>{if(disposed)throw Error('Disposed');return {phase:driver.get(),state:copy(state),scene:campaign.observe(state),dialogue:dialogue?{text:dialogue.text,choices:copy(dialogue.choices)}:null,pending:pending&&copy(pending),last:last&&copy(last),intent:npcIntent(state),ending:campaign.ending(state)};};
 const receipt=(r,status)=>{if(!r||r.transactionId!==pending?.id||r.experiment!==pending.experiment||r.choice!==pending.choice||r.status!==status)throw Error('World receipt mismatch');};
 const makeDialogue=()=>{const scene=campaign.observe(state);if(!scene)throw Error('Campaign complete');const d=dialogueFactory(scene);if(!equal(d.choices.map(c=>c.id),scene.choices.map(c=>c.id)))throw Error('Ink/core choice mismatch');return d;};
 return Object.freeze({
 view,
 issue(){guard('idle');if(!campaign.observe(state))throw Error('Campaign complete');send('ISSUE');return view();},
 open(){guard('order');const d=makeDialogue();send('OPEN');dialogue=d;return view();},
 select(id){guard('deliberation');const scene=campaign.observe(state),choice=scene.choices.find(c=>c.id===id);if(!choice)throw Error('Unavailable choice');const fresh=makeDialogue();if(fresh.select(id)!==id)throw Error('Ink selected wrong choice');const token={id:sessionId+':'+(++serial),experiment:scene.id,choice:id,expected:expectedEffects(choice,keys)};send('SELECT');pending=token;dialogue=null;return view();},
 confirm(r){guard('executing');receipt(r,'completed');if(!r.effects||!equal(Object.keys(r.effects).sort(),Object.keys(pending.expected).sort())||!Object.entries(pending.expected).every(([k,v])=>equal(r.effects[k],v)))throw Error('Observed effects differ from authored outcome; reconciliation required');send('CONFIRM');return view();},
 commit(){guard('confirmed');const next=campaign.choose(state,pending.choice);send('COMMIT');state=next;last=pending;pending=null;return view();},
 cancel(r){guard('executing');receipt(r,'cancelled');if(!r.effects||Object.keys(r.effects).length)throw Error('Cancellation requires no committed effects');const d=makeDialogue();send('CANCEL');pending=null;dialogue=d;return view();},
 fail(r){guard('executing');receipt(r,'failed');if(!r.effects||Object.keys(r.effects).length)throw Error('Failed action requires reconciliation');send('FAIL');pending=null;return view();},
 retry(){guard('failed');const d=makeDialogue();send('RETRY');dialogue=d;return view();},
 next(){guard('committed');send('NEXT');return view();},
 steerNpc(role,input){if(disposed)throw Error('Disposed');const intent=npcIntent(state)[role];if(!intent)throw Error('Unknown NPC');if(['recover','observe','monitor','detained','unknown'].includes(intent))return [0,0,0];return steer(input);},
 save(){if(disposed||pending)throw Error('Cannot save unresolved world action');return campaign.save(state);},
 dispose(){if(pending)throw Error('Resolve world action first');if(!disposed){driver.stop?.();disposed=true;}}
 });
}
