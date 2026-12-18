import { CausalityEngine } from './causality.mjs';
const valid=k=>typeof k==='string'&&/^[\w.-]+$/.test(k)&&!['constructor','prototype','__proto__'].includes(k);
export function compileStory(worlds, bridges=[], {maxStates=20000, endings=[]}={}) {
 const rules=[], bindings=new Map(), ids=new Set();
 const add=r=>{if(!valid(r.id)||ids.has(r.id))throw Error('Invalid or duplicate event '+r.id);ids.add(r.id);rules.push(r);};
 for(const w of worlds){if(!valid(w.id))throw Error('Invalid world');for(const e of w.events){if(!valid(e.id))throw Error('Invalid event');const id=w.id+'.'+e.id;add({...e,id,world:w.id,requires:(e.requires||[]).map(k=>w.id+'.'+k),group:e.group?w.id+'.'+e.group:undefined});const key=JSON.stringify([w.id,e.signal??e.id]);if(bindings.has(key))throw Error('Duplicate signal '+key);bindings.set(key,id);}}
 for(const r of bridges)add({...r});
 for(const r of rules)for(const k of r.requires||[])if(!ids.has(k))throw Error('Missing prerequisite '+k);
 for(const k of endings)if(!ids.has(k))throw Error('Unknown ending '+k);
 const seen=new Set(), reached=new Set(), deadEnds=[];const queue=[new CausalityEngine(rules).snapshot()];let truncated=false;
 while(queue.length){const s=queue.pop();const key=JSON.stringify([Object.entries(s.facts).sort(),Object.keys(s.completed).sort(),Object.entries(s.choices).sort()]);if(seen.has(key))continue;if(seen.size>=maxStates){truncated=true;break;}seen.add(key);const engine=new CausalityEngine(rules,s);const next=rules.filter(r=>engine.available(r.id));if(!next.length&&endings.length&&!endings.some(k=>s.completed[k]))deadEnds.push(Object.keys(s.completed));for(const r of next){reached.add(r.id);const branch=new CausalityEngine(rules,s);branch.dispatch(r.id,r.world);queue.push(branch.snapshot());}}
 return {rules,diagnostics:{truncated,states:seen.size,unreachable:rules.filter(r=>!reached.has(r.id)).map(r=>r.id),deadEnds},create(saved){const engine=new CausalityEngine(rules,saved);return {engine,signal(world,event){const id=bindings.get(JSON.stringify([world,event]));return id?engine.dispatch(id,world):false;}};}};
}
