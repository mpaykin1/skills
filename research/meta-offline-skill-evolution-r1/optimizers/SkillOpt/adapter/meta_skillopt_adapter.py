"""Source-only META guard for authorized offline skill candidates.
No model provider, CLI, session harvesting, adoption, or live-skill writes.
Upstream MIT sources are unchanged under vendor/; use their edit/gate logic.
"""
from __future__ import annotations
import hashlib,importlib.util,json,math,pathlib,sys
from dataclasses import dataclass
from typing import Callable,Any
HERE=pathlib.Path(__file__).resolve().parent

def _load(name):
 p=HERE/'vendor'/f'{name}.py';spec=importlib.util.spec_from_file_location(f'_meta_skillopt_vendor_{name}',p);m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m);return m
GATE=_load('gate');EDIT=_load('skill')
def sha(s):return hashlib.sha256(s.encode('utf-8') if isinstance(s,str) else s).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
@dataclass(frozen=True)
class Task:
 id:str
 split:str
 content_digest:str  # Caller computes stable normalized task-content digest from authorized fixture.

# The adapter receives only caller-authorized explicit task records and callback. No discovery.
def propose(base:str,edits:list[dict],tasks:list[Task],evaluate:Callable[[str,Task],dict],*,protected_literals:tuple[str,...]=(),max_edits:int=1,objective:str='quality')->dict:
 need(isinstance(base,str) and base.strip(),'empty base');need(max_edits>0 and 0<len(edits)<=max_edits,'edit budget violation');need(objective in ('quality','lower_cost'),'unknown objective');need(all(t.split in ('train','val','test') for t in tasks),'invalid task split');need(len(set(t.id for t in tasks))==len(tasks),'duplicate task IDs');need(len(set(t.content_digest for t in tasks))==len(tasks),'task content overlap/leak');need(all(t.id and len(t.content_digest)==64 and all(c in '0123456789abcdef' for c in t.content_digest) for t in tasks),'invalid task digest');val=[t for t in tasks if t.split=='val'];need(any(t.split=='train' for t in tasks) and len(val)>=2 and any(t.split=='test' for t in tasks),'disjoint train/val/test required');need(all(isinstance(x,str) and x and base.count(x)==1 for x in protected_literals),'protected literals must be unique in source')
 # No model-proposed marker injection, ambiguous target, or upstream missing-anchor fallback.
 candidate=base;reports=[]
 for e in edits:
  op=e.get('op');need(op in ('append','replace','delete','insert_after'),'unsupported edit');target=e.get('target','') or '';content=e.get('content','') or '';need(isinstance(target,str) and isinstance(content,str),'text edit required');need(not any(x in content for x in ('<!-- SLOW_UPDATE_START -->','<!-- SLOW_UPDATE_END -->','<!-- APPENDIX_START -->','<!-- APPENDIX_END -->')),'protected marker injection');
  if op!='append':need(target and candidate.count(target)==1,'target missing or ambiguous')
  candidate,rr=EDIT.apply_patch_with_report(candidate,{'edits':[e]});need(len(rr)==1 and rr[0]['status'].startswith('applied_'),'upstream edit not applied');reports.extend(rr)
 need(candidate!=base,'no-op candidate');need(all(candidate.count(x)==1 for x in protected_literals),'protected literal changed/duplicated')
 # Exact protected constraints remain at caller's chosen source-level scope; evaluate all heldout rows.
 def rows(s):
  result=[]
  for t in val:
   q=evaluate(s,t);need(isinstance(q,dict),'missing evaluator result');quality=q.get('quality');critical=q.get('critical');cost=q.get('cost');need(isinstance(quality,(int,float)) and not isinstance(quality,bool) and math.isfinite(quality) and 0<=quality<=1,'invalid/unscorable quality');need(isinstance(critical,bool),'missing hard gate');
   if objective=='lower_cost':need(isinstance(cost,(int,float)) and not isinstance(cost,bool) and math.isfinite(cost) and cost>=0,'unscorable cost')
   result.append({'task_id':t.id,'quality':float(quality),'critical':critical,'cost':float(cost) if isinstance(cost,(int,float)) and not isinstance(cost,bool) and math.isfinite(cost) else None})
  return result
 before,after=rows(base),rows(candidate);a=sum(x['quality'] for x in before)/len(val);b=sum(x['quality'] for x in after)/len(val);regress=[x['task_id'] for x,y in zip(before,after) if y['quality']<x['quality'] or not y['critical']];hard=not regress and all(x['critical'] for x in before) and all(y['critical'] for y in after)
 if objective=='quality':old,new=a,b
 else:
  need(all(x['quality']==y['quality'] for x,y in zip(before,after)),'cost comparison requires exact quality parity');old=-sum(x['cost'] for x in before)/len(val);new=-sum(x['cost'] for x in after)/len(val)
 gate=GATE.compare_gate_scores(candidate,new if hard else None,base,old,base,old,0,1);accepted=hard and gate.action=='accept_new_best'
 return {'status':'PROPOSAL_ACCEPTED_STAGING_ONLY' if accepted else 'HOLD_REJECTED','base_sha256':sha(base),'candidate_sha256':sha(candidate),'selected_sha256':sha(candidate if accepted else base),'objective':objective,'baseline':old,'candidate_score':new,'critical_nonregression':hard,'regressed_tasks':regress,'rows_before':before,'rows_after':after,'upstream_gate':gate.action,'edit_status':[x['status'] for x in reports],'proposal':candidate if accepted else None,'candidate_retained':candidate,'no_adoption':True}

def stage(out:pathlib.Path,receipt:dict)->pathlib.Path:
 # Explicit new staging folder, no overwrite and no live input path is accepted.
 need(not out.exists(),'staging folder must not exist');out.mkdir(parents=True);artifact=receipt.get('proposal');copy={k:v for k,v in receipt.items() if k not in ('proposal','candidate_retained')};(out/'receipt.json').write_text(json.dumps(copy,indent=2),encoding='utf-8');(out/'candidate.md').write_text(receipt['candidate_retained'],encoding='utf-8');
 if artifact is not None:(out/'proposed_SKILL.md').write_text(artifact,encoding='utf-8')
 return out
