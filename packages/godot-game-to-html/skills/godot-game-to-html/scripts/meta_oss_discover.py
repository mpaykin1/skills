#!/usr/bin/env python3
"""Rank authorized GitHub repository metadata; never download or approve source."""
import argparse,json,re
from pathlib import Path
PERMISSIVE={'MIT','BSD-2-Clause','BSD-3-Clause','ISC','Apache-2.0','CC0-1.0'}
TASKS={
 'water':['water','ocean','fluid','wave','fft','buoyancy'],
 'flock':['boid','flock','swarm','steering','murmuration'],
 'shader':['shader','glsl','hlsl','render','lighting','blur'],
 'physics':['physics','collision','rigid','constraint','simulation'],
 'animation':['animation','rig','motion','ik','skeletal'],
}
def rank(items,task):
 if task not in TASKS:raise ValueError('unsupported task')
 found={}
 for r in items:
  name=r.get('full_name',r.get('repository_full_name',''))
  if not re.fullmatch(r'[\w.-]+/[\w.-]+',name):continue
  desc=r.get('description') or ''
  terms=[t for t in TASKS[task] if t in (name+' '+desc).lower()]
  if not terms:continue
  lic=r.get('license') or {}
  if not isinstance(lic,dict):lic={}
  spdx=lic.get('spdx_id','NOASSERTION');commit=r.get('pinned_commit')
  ok=r.get('visibility','public')=='public' and not r.get('private',False) and not r.get('archived',False) and spdx in PERMISSIVE and isinstance(commit,str) and bool(re.fullmatch('[a-f0-9]{40}',commit))
  # Relevance before popularity. Metadata is advisory, never a rights determination.
  score=10*len(terms)+min(5,int((r.get('stargazers_count') or 0)**.25))
  x=dict(repository=name,description=desc,license_hint=spdx,revision=commit,task=task,score=score,matched=terms,status='requires-file-license-review' if ok else 'hold',source_url=f'https://github.com/{name}',approved=False)
  if name not in found or x['score']>found[name]['score']:found[name]=x
 return sorted(found.values(),key=lambda x:(x['status']!='requires-file-license-review',-x['score'],x['repository']))
def main():
 p=argparse.ArgumentParser();p.add_argument('metadata',type=Path);p.add_argument('--task',choices=TASKS,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 rows=json.loads(a.metadata.read_text());assert isinstance(rows,list)
 with a.out.open('x') as f:json.dump({'schema':'meta-oss-shortlist-v1','task':a.task,'candidates':rank(rows,a.task)},f,indent=2)
if __name__=='__main__':main()
