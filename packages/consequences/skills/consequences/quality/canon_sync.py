"""Private source-revision gate. Never auto-publishes or fetches a user account."""
import argparse, hashlib, json, unicodedata
from pathlib import Path
def _hash(s):return hashlib.sha256(unicodedata.normalize('NFC',s).encode()).hexdigest()
def revision_gate(old, new, branch=None):
 ids=[x['id'] for x in new]
 if len(ids)!=len(set(ids)):return {'pass':False,'reason':'ambiguous duplicate source message id'}
 prior={x['id']:x for x in old['messages']};latest={x['id']:x for x in new}
 # Unchanged order of connector artifacts is not semantically authoritative.
 removed=sorted(set(prior)-set(latest));added=sorted(set(latest)-set(prior))
 edited=[k for k in sorted(set(prior)&set(latest)) if _hash(latest[k]['sourceRenderText'])!=prior[k]['sha256']]
 wrong=branch is not None and branch!=old['conversation']
 return {'pass':not(wrong or removed or added or edited),'different_branch':wrong,'removed':removed,'added':added,'edited':edited,'action':'hold affected authoring and adjudicate the latest owner correction or new branch; do not serve an obsolete replacement or use a generated synonym.'}
def validate(c, source):
 by={x['id']:x for x in source}; seen=set()
 for p in c['cards']:
  s=p['source'];assert s['message_id'] in by and p['id'] not in seen
  seen.add(p['id']);assert _hash(by[s['message_id']]['sourceRenderText'])==s['content_sha256']
  assert p['status'] in {'active','active-with-correction'}
  for i,o in enumerate(p['choices'],1):
   assert o['id']==p['id']+'.'+str(i) and o['index']==i and o['label'].strip()
 for p in c['excluded']:assert p['id'] not in seen
 for p in c['corrections']:assert p['owner'] in by and by[p['owner']]['role']=='user' and all(v in by for v in p['prior']+p['corrected'])
 return {'activeCards':len(seen),'activeSourcePositions':sum(len(p['choices']) for p in c['cards']),'suppressedDraftsOrAliases':len(c['excluded'])}
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('manifest',type=Path);ap.add_argument('current_source',type=Path);ap.add_argument('corpus',type=Path);ap.add_argument('--branch')
 a=ap.parse_args();old,new,c=[json.loads(p.read_text()) for p in (a.manifest,a.current_source,a.corpus)]
 verdict=revision_gate(old,new,a.branch)
 if verdict['pass']:verdict.update(validate(c,new))
 print(json.dumps(verdict,ensure_ascii=False));raise SystemExit(not verdict['pass'])
