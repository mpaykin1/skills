// Living Ink v0.2.0: verifies progress integrity, not artistic similarity.
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync(new URL('./art-plan.json',import.meta.url),'utf8'));
const skill=fs.readFileSync(new URL('./SKILL.md',import.meta.url),'utf8');
const rows=[...skill.matchAll(/^\|(\d\d)\|[^|]+\|[^|]+\|([UPIVBA])\|$/gm)];
const fail=m=>{throw new Error(m)};
if(rows.length!==64||new Set(rows.map(r=>r[1])).size!==64)fail('64 unique technical entries required');
const ids=new Map(p.atoms.map(a=>[a.id,a]));
if(ids.size!==p.atoms.length)fail('duplicate artistic ID');
const statuses=new Set(['todo','in_progress','candidate','accepted','blocked']);
const okString=x=>typeof x==='string'&&x.trim().length>0;
for(const a of p.atoms){
 if(!statuses.has(a.status)||!okString(a.accept)||!okString(a.reference))fail('invalid atom '+a.id);
 for(const id of a.depends)if(!ids.has(id)||p.atoms.indexOf(ids.get(id))>=p.atoms.indexOf(a))fail('dependency order '+a.id);
 if(a.components.some(id=>!rows.some(r=>Number(r[1])===id)))fail('unknown technical id '+a.id);
 if(a.status==='blocked'&&!okString(a.blocker))fail('missing blocker '+a.id);
 if(['candidate','accepted'].includes(a.status)){
  const c=a.candidate;
  if(!c||!okString(c.html)||!okString(c.commit)||!okString(c.visibleChange)||!okString(c.verification))fail('missing actual candidate metadata '+a.id);
  if(a.depends.some(id=>!['candidate','accepted'].includes(ids.get(id).status)))fail('unfinished candidate dependency '+a.id);
 }
 if(a.status==='accepted'){
  const v=a.accepted;
  if(!v||!okString(v.referenceComparison)||!okString(v.reviewer)||!okString(v.decision)||v.decision!=='accepted'||!Array.isArray(v.criteria)||!v.criteria.length||v.criteria.some(c=>!okString(c.name)||!Number.isFinite(c.score)||c.score<70||c.score>100||!okString(c.basis)))fail('missing explicit artistic acceptance '+a.id);
  if(a.depends.some(id=>ids.get(id).status!=='accepted'))fail('unaccepted dependency '+a.id);
 }
}
const v=rows.filter(r=>r[2]==='V').length, installed=rows.filter(r=>['I','V'].includes(r[2])).length,accepted=p.atoms.filter(a=>a.status==='accepted').length,candidate=p.atoms.filter(a=>a.status==='candidate').length;
const next=p.atoms.find(a=>['todo','in_progress'].includes(a.status)&&a.depends.every(id=>['accepted','candidate'].includes(ids.get(id).status)));
console.log(JSON.stringify({technical:{installed,verified:v,total:rows.length,remaining:rows.length-v},art:{accepted,candidate,total:p.atoms.length,remaining:p.atoms.length-accepted,next:next?.id??null}},null,2));
