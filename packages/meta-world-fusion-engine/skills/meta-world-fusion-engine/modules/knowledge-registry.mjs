// Explicitly approved, versioned reusable fixes. Never executes stored code.
const clone = v => JSON.parse(JSON.stringify(v));
const categories = new Set(['graphics','performance','animation','transition','collision','story','recovery']);
export class KnowledgeRegistry {
 constructor(storage){this.storage=storage;this.entries=new Map();this.queue=Promise.resolve();}
 validate(r){if(!r||!['id','version','source','module','license'].every(k=>typeof r[k]==='string'&&r[k].trim())||!categories.has(r.category)||!Array.isArray(r.requires)||!r.requires.every(x=>typeof x==='string')||!['candidate','approved','revoked'].includes(r.status))throw Error('Invalid knowledge record');if(r.status==='approved'&&(!r.verification||typeof r.verification!=='string'))throw Error('Approval requires verification reference');return clone(r);}
 key(r){return JSON.stringify([r.id,r.version]);}
 async load(){const rows=await this.storage?.load?.()??[];const next=new Map();for(const row of rows){const r=this.validate(row);next.set(this.key(r),r);}this.entries=next;}
 record(row){const r=this.validate(row);const job=this.queue.then(async()=>{const next=new Map(this.entries);const key=this.key(r),old=next.get(key);if(old?.status==='revoked'&&r.status!=='revoked')throw Error('Revoked version cannot be reactivated');next.set(key,r);await this.storage?.save?.(clone([...next.values()]));this.entries=next;return clone(r);});this.queue=job.catch(()=>{});return job;}
 recommend({category,capabilities=[]}={}){const available=new Set(capabilities);return clone([...this.entries.values()].filter(r=>r.status==='approved'&&(!category||r.category===category)&&r.requires.every(x=>available.has(x))));}
 async apply(record,host){const r=this.entries.get(this.key(record));if(!r||r.status!=='approved')throw Error('Solution not approved');if(!r.requires.every(x=>host.capabilities.includes(x)))throw Error('Incompatible solution');if(!host.transaction||!host.applyModule||!host.validate)throw Error('Transactional host required');return host.transaction(async()=>{await host.applyModule(r.module,clone(r));if(!await host.validate(clone(r)))throw Error('Solution validation failed');return clone(r);});}
}
