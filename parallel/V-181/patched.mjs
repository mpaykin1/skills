import {lstat,readdir,readFile,mkdir,mkdtemp,cp,rename,rm,realpath} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

async function kind(path) {
  try { const s=await lstat(path); return s.isDirectory()?'dir':s.isFile()?'file':'other'; }
  catch(e) { if(e.code==='ENOENT') return 'missing'; throw e; }
}
async function directory(path) { if(await kind(path)!=='dir') throw Error('Not a real directory: '+path); }
async function regular(path) { if(await kind(path)!=='file') throw Error('Not a regular file: '+path); }
async function inspect(path) {
  await directory(path);
  for(const e of await readdir(path,{withFileTypes:true})) {
    if(e.name.toLowerCase()==='.git') throw Error('Forbidden entry: '+e.name);
    const p=join(path,e.name);
    if(e.isDirectory()) await inspect(p); else await regular(p);
  }
}

// Operates only on the disposable Pages checkout, not on the live site.
// The caller must gate artifacts first and commit only after this returns.
export async function reconcilePublication({site,green}) {
  site=resolve(site); green=resolve(green);
  if(site===green||site.startsWith(green+'/')||green.startsWith(site+'/')) throw Error('Roots must be disjoint');
  await directory(site); await directory(green);
  site=await realpath(site); green=await realpath(green);
  if(site===green||site.startsWith(green+'/')||green.startsWith(site+'/')) throw Error('Roots must be disjoint');
  const accepted=join(site,'real-ascii-converter'), target=join(site,'real-ascii-auto');
  await directory(accepted);
  const island=join(green,'island'); await directory(island);
  for(const name of ['index.html','ascii.html']) {
    const a=join(accepted,name), b=join(island,name); await regular(a); await regular(b);
    if(!(await readFile(a)).equals(await readFile(b))) throw Error('Accepted Island differs: '+name);
  }
  const ids=(await readdir(green)).sort();
  for(const id of ids) {
    if(!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw Error('Invalid game ID: '+id);
    const src=join(green,id); await inspect(src); await regular(join(src,'index.html'));
    if(!(await readFile(join(src,'index.html'))).length) throw Error('Empty index: '+id);
  }
  const targetKind=await kind(target);
  if(targetKind!=='dir'&&targetKind!=='missing') throw Error('Unsafe publication root');
  for(const id of ids) {
    const k=await kind(join(target,id));
    if(k!=='dir'&&k!=='missing') throw Error('Unsafe existing destination: '+id);
  }
  const stage=await mkdtemp(join(site,'.real-ascii-stage-'));
  const staged=join(stage,'new'), backup=join(stage,'old');
  const changed=[]; let created=false;
  try {
    await mkdir(staged); await mkdir(backup);
    for(const id of ids) await cp(join(green,id),join(staged,id),{recursive:true,errorOnExist:true,force:false});
    if(targetKind==='missing'){await mkdir(target);created=true;}
    for(const id of ids) {
      const dst=join(target,id), old=join(backup,id);
      const hadOld=(await kind(dst))==='dir';
      if(hadOld) await rename(dst,old);
      changed.push({id,hadOld});
      await rename(join(staged,id),dst);
    }
  } catch(error) {
    // No git commit until the full set is ready. Restore checkout on failure.
    for(const {id,hadOld} of changed.reverse()) {
      const dst=join(target,id); await rm(dst,{recursive:true,force:true});
      if(hadOld) await rename(join(backup,id),dst);
    }
    if(created) await rm(target,{recursive:true,force:true});
    throw error;
  } finally { await rm(stage,{recursive:true,force:true}); }
  return ids;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(process.argv.length!==4) throw Error('Usage: node reconcile-publication.mjs SITE GREEN');
  console.log('Reconciled green games: '+(await reconcilePublication({site:process.argv[2],green:process.argv[3]})).join(', '));
}
