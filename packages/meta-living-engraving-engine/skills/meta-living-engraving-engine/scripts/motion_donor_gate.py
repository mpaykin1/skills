#!/usr/bin/env python3
"""Production admission rule: only matched, licensed existing motion sources.
No procedural/authored fallback. This is a policy gate; real retarget/visual tests must follow.
"""
import argparse,json,hashlib,re
from pathlib import Path
REQUIRED_SEARCH={'authorized_META_games','META_Assets','licensed_open_motion_libraries'}
ALLOWED_RIGHTS={'owner_authorized','CC0','CC-BY','MIT','BSD','Apache-2.0','compatible_verified'}
REQUIRED_QA={'actual_track_decode','anatomical_retarget','neutral_stance','contact','collision','native_multiview','runtime'}
def check(m,read_payload=True):
 errs=[];matches={};phase=m.get('phase','preflight')
 if not isinstance(m,dict):return {'status':'HOLD_TRANSFER_TO_CLAUDE','errors':['manifest object required'],'notify_owner':True,'allow_authored_fallback':False}
 if phase not in {'preflight','acceptance'}:errs.append('unknown phase')
 if m.get('allow_authored_fallback') is not False:errs.append('own anatomical movement is strictly prohibited')
 search=m.get('search',{});requested=m.get('requested_motions',[])
 if not isinstance(search,dict) or set(search)!=REQUIRED_SEARCH or any(not isinstance(v,dict) or v.get('checked') is not True or not v.get('evidence') for v in search.values()):errs.append('all three authorized donor search classes require evidence')
 if not isinstance(requested,list) or not requested or len(set(requested))!=len(requested):errs.append('unique requested motion names required');requested=[]
 for c in m.get('matches',[]):
  try:
   name=c['motion'];src=c['source'];sha=c['sha256'];clip=c['source_clip'];rights=c['rights'];provenance=c['provenance'];samples=c['source_samples'];semantic=c['semantic_match']
   if name in matches or name not in requested or c.get('method')!='actual_donor_retarget' or rights not in ALLOWED_RIGHTS or not provenance or not clip or not semantic or not isinstance(samples,int) or samples<2 or not re.fullmatch('[0-9a-f]{64}',sha):raise ValueError('missing source, license, semantic match, or actual track evidence')
   if read_payload and hashlib.sha256(Path(src).read_bytes()).hexdigest()!=sha:raise ValueError('source hash mismatch')
   if phase=='acceptance':
    qa=c.get('qa',{});assert set(qa)>=REQUIRED_QA and all(qa[k] is True for k in REQUIRED_QA),'native retarget/QA failure'
   matches[name]=c
  except (KeyError,TypeError,ValueError,AssertionError,OSError) as e:errs.append(str(e))
 missing=[n for n in requested if n not in matches]
 if missing:errs.append('matched donor missing for '+', '.join(missing))
 if errs:return {'status':'HOLD_TRANSFER_TO_CLAUDE','errors':errs,'missing':missing,'notify_owner':True,'allow_authored_fallback':False}
 return {'status':'DONOR_PREFLIGHT_PASS' if phase=='preflight' else 'DONOR_ACCEPTANCE_PASS','matched':list(matches),'notify_owner':False,'allow_authored_fallback':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('manifest');a=p.parse_args()
 try:r=check(json.loads(Path(a.manifest).read_text()))
 except Exception as e:r={'status':'HOLD_TRANSFER_TO_CLAUDE','errors':[str(e)],'notify_owner':True,'allow_authored_fallback':False}
 print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(0 if r['status'].endswith('PASS') else 2)
