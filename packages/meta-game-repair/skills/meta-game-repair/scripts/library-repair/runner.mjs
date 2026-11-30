import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const sha = /^[a-f0-9]{64}$/i;
const text = (v) => typeof v === 'string' ? v : '';
const words = (v) => Array.isArray(v) ? v.filter(x=>typeof x==='string') : [];
// A normalized *metadata* view exported from the authoritative Fusion catalog.
// No source file is imported, opened, copied or executed by this tool.
export function normalize(records) {
  assert(Array.isArray(records), 'catalog.records must be an array');
  assert(records.length <= 100000, 'catalog too large');
  const ids = new Set();
  return records.map(r => {
    assert(r && typeof r.id==='string' && r.id.length && !ids.has(r.id), 'unique catalog id required');
    ids.add(r.id);
    assert(typeof r.sourceSha256==='string' && sha.test(r.sourceSha256), `source hash missing: ${r.id}`);
    assert(typeof r.catalogRef==='string' && r.catalogRef.length, `catalog reference missing: ${r.id}`);
    return {id:r.id,title:text(r.title),description:text(r.description),tags:words(r.tags).join(' '),symbols:words(r.symbols).join(' '),events:words(r.events).join(' '),kind:text(r.kind),engine:text(r.engine),engineVersion:text(r.engineVersion),assetFormat:text(r.assetFormat),identity:text(r.identity),sourceSha256:r.sourceSha256.toLowerCase(),catalogRef:r.catalogRef,rightsStatus:text(r.rightsStatus),approvalStatus:text(r.approvalStatus)};
  });
}
export function compatible(record, constraints={}) {
  for(const k of ['kind','engine','engineVersion','assetFormat','identity']) {
    if(constraints[k] !== undefined && record[k] !== constraints[k]) return false;
  }
  // Even a matching entry is not an authorization. The source-specific gate
  // must revalidate permissions, identity and live hashes before admission.
  return true;
}
export async function search(catalog, query, constraints={}, limit=20) {
  assert(catalog && typeof catalog.revision==='string' && catalog.revision.length, 'catalog revision required');
  assert(typeof query==='string' && query.trim() && query.length<=1000, 'bounded nonempty query required');
  assert(Number.isInteger(limit) && limit>=1 && limit<=100);
  const docs=normalize(catalog.records).filter(r=>compatible(r,constraints));
  const {default: MiniSearch}=await import('minisearch');
  const index=new MiniSearch({fields:['title','description','tags','symbols','events'],storeFields:[],searchOptions:{boost:{title:3,symbols:3,events:2,tags:2},prefix:true,fuzzy:0.2}});
  index.addAll(docs);
  const byId=new Map(docs.map(d=>[d.id,d]));
  const hits=index.search(query).sort((a,b)=>b.score-a.score || (a.id<b.id?-1:a.id>b.id?1:0)).slice(0,limit).map(hit=>({...byId.get(hit.id),score:hit.score,admission:'requires_source_gate'}));
  return {catalogRevision:catalog.revision,query,constraints,candidates:hits};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [file,query,filter='{}',count='20']=process.argv.slice(2);
  assert(file && query,'Usage: node runner.mjs catalog.json "query" \'{"engine":"three"}\' 20');
  const bytes=await readFile(resolve(file));
  assert(bytes.length<=64*1024*1024,'catalog exceeds size limit');
  console.log(JSON.stringify(await search(JSON.parse(bytes.toString('utf8')),query,JSON.parse(filter),Number(count))));
}
