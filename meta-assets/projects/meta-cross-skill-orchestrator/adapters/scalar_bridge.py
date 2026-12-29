"""Executable META cross-skill adapter for rights-pinned, validated scalar translations."""
import hashlib,json,math,re,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inputs(project):
 s=project.get('oss_scalar')
 if s is None:return None
 root=Path(project['staging']).resolve(strict=True)
 def checked(rel,expected):
  p=(root/rel).resolve(strict=True)
  if not p.is_relative_to(root) or not p.is_file() or p.stat().st_size>2**20:raise ValueError('unsafe source or notice')
  if sha(p)!=expected:raise ValueError('source/notice changed after review')
  return p
 if s.get('rights_reviewed') is not True or not s.get('review_basis') or not re.fullmatch(r'[a-f0-9]{40,64}',s.get('revision','')):raise ValueError('explicit pinned rights review required')
 if not re.fullmatch(r'https://github\.com/[\w.-]+/[\w.-]+/blob/[a-f0-9]{40,64}/[^\s]+',s.get('source_url','')) or ('/blob/'+s['revision']+'/') not in s['source_url']:raise ValueError('source URL must match immutable revision')
 src=checked(s['source'],s['source_sha256']);notices=[checked(x['path'],x['sha256']) for x in s['notices']]
 if not notices:raise ValueError('license notices required')
 sels=s['selectors'];aliases=[x.split('=',1)[1] for x in sels]
 samples=s['samples']
 if not isinstance(samples,dict) or set(samples)!=set(aliases) or len(aliases)!=len(set(aliases)):raise ValueError('native/reference sample coverage required')
 for name,rows in samples.items():
  if not 3<=len(rows)<=5000:raise ValueError('sample budget')
  for row in rows:
   if not isinstance(row['args'],list) or not all(type(x) in (int,float) and math.isfinite(x) for x in row['args']) or type(row['expected']) not in (int,float) or not math.isfinite(row['expected']):raise ValueError('finite samples required')
 tol=s.get('tolerance',1e-7)
 if type(tol) not in (float,int) or not 0<=tol<=1e-4:raise ValueError('invalid tolerance')
 if s.get('validation_basis') not in ('native-godot','native-csharp','independent-float32-reference'):raise ValueError('validation basis required')
 return s,root,src,notices,tol
def scalar_adapter(project,phase,proposal):
 v=inputs(project)
 if v is None:return None
 s,root,src,notices,tol=v
 if phase=='assess':return {'task':'translate and compare reviewed pure scalar functions','target':'oss-scalar-'+s['source_sha256'][:16],'priority':35}
 if phase!='execute':raise ValueError('unsupported phase')
 out=root/('portable-'+s['source_sha256'][:16])
 cmd=[sys.executable,str(HERE/'scalar_translate.py'),str(src),'--lang',s['language'],'--source-url',s['source_url'],'--revision',s['revision'],'--out',str(out)]
 for sel in s['selectors']:cmd+=['--select',sel]
 for notice in notices:cmd+=['--notice',str(notice)]
 subprocess.run(cmd,check=True,timeout=20,capture_output=True)
 # Only the translator-generated, allow-listed pure scalar module is loaded.
 js='''import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const input=JSON.parse(fs.readFileSync(0,'utf8')),m=await import(pathToFileURL(process.argv[1]).href);
let count=0,maxError=0;
for(const [name,rows] of Object.entries(input.samples))for(const row of rows){
 const actual=m[name](...row.args),error=Math.abs(actual-row.expected);
 if(!Number.isFinite(actual)||error>input.tolerance)throw new Error('value mismatch '+name+' '+error);
 count++;maxError=Math.max(maxError,error);
}
console.log(JSON.stringify({count,maxError}));'''
 p=subprocess.run(['node','--input-type=module','-e',js,str(out/'scalar.mjs')],input=json.dumps({'samples':s['samples'],'tolerance':tol}),text=True,capture_output=True,check=True,timeout=30)
 result=json.loads(p.stdout);meta=json.loads((out/'source.json').read_text());meta.update(validation_basis=s['validation_basis'],samples=result['count'],max_error=result['maxError'],status='validated candidate; not production game approval')
 (out/'source.json').write_text(json.dumps(meta,indent=2))
 return {'validated':True,'artifacts':[str(out/'scalar.mjs'),str(out/'source.json')]}
