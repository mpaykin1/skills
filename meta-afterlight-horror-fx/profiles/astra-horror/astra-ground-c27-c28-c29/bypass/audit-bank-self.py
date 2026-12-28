"""Actual source bank, rocks, perforated debris, and rail/sleeper triangle self-intersection audit. Excludes only face pairs that share an identical vertex; no sphere or silhouette proxy."""
from pathlib import Path as P
import subprocess
p=P(__file__).resolve().parent;s=(p/'ground-preserved-props.part').read_text()
a=s.index(' for(let[name,obj]');b=s.index(' const F=[',a);s=s[:a]+s[b:]
a=s.index(' const groups=');s=s[:a]+"""
 const audited=fixtures.filter(q=>['ground','timber','rails','fixtures'].includes(q.kind)).map((r,i)=>clean(r,i));
 const z=await import('node:zlib');fs.writeFileSync('bank-self.input.gz',z.gzipSync(JSON.stringify(audited)));console.log('exact members',audited.length);
 }}import fs from 'node:fs';main().catch(e=>{console.error(e);process.exitCode=1});"""
e=(p/'supported-cpu-generated.mjs').read_text();e=e[:e.index(' // Compare source-selected physical paths before/after.')]+s;(p/'bank-self.generated.mjs').write_text(e);subprocess.run(['node',str(p/'bank-self.generated.mjs')],cwd=p,check=True)
subprocess.run(['blender','-b','-t','1','--factory-startup','--python-exit-code','1','-P',str(p/'bank-self-bvh.py')],cwd=p,check=True)
