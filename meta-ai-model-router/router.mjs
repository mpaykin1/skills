// Pure router: no paid calls or network side effects.
export const modules = Object.freeze({geometry:'Three.js',shader:'Three.js',rigging:'Blender',optimization:'Atlas Lithium',horror:'Afterlight',lighting:'Living Light',damage:'Organic Irregularity',validation:'Precision Guard'});
export function route({task,candidates=[],budget=0,minQuality=0.8,minFPS=30,maxAgeDays=30,now=Date.now()}={}){
 const module=modules[task];
 if(!module || ![budget,minQuality,minFPS,maxAgeDays,now].every(Number.isFinite)||budget<0||minQuality<0||minQuality>1||minFPS<0||maxAgeDays<0) return {status:'blocked',reason:'invalid constraints or task'};
 const accepted=[], rejected=[];
 for(const c of candidates){
 const age=(now-Date.parse(c.verifiedAt))/86400000;
 const valid=c.available===true&&c.licenseApproved===true&&c.geometryValid===true&&c.comparable===true&&typeof c.source==='string'&&c.source.length>0&&Array.isArray(c.tasks)&&c.tasks.includes(task)&&Number.isFinite(age)&&age>=0&&age<=maxAgeDays&&[c.cost,c.quality,c.fps].every(Number.isFinite)&&c.cost>=0&&c.cost<=budget&&c.quality>=minQuality&&c.quality<=1&&c.fps>=minFPS;
 (valid?accepted:rejected).push(c);
 }
 accepted.sort((a,b)=>b.quality-a.quality||a.cost-b.cost||b.fps-a.fps||String(a.id).localeCompare(String(b.id)));
 return accepted.length?{status:'selected',module,candidate:accepted[0],rejected:rejected.map(c=>c.id)}:{status:'blocked',module,reason:'No verified candidate meets constraints',rejected:rejected.map(c=>c.id)};
}
