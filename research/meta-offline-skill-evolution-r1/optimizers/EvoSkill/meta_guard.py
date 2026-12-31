"""Safe offline EvoSkill adapter: candidate-only, always quarantined, no auto-adopt."""
from __future__ import annotations
import hashlib, json, math, os, re, subprocess, sys, tempfile
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Callable
VENDOR=Path(__file__).resolve().parent/'vendor'
if 'src' in sys.modules: raise RuntimeError('EvoSkill isolated import namespace already in use')
sys.path.insert(0,str(VENDOR))
from src.loop.helpers import build_proposer_query
from src.registry.manager import ProgramManager
from src.registry.models import ProgramConfig
from src.feedback_descent import FeedbackDescent, EvaluationResult
IDENT=re.compile(r'^[a-z][a-z0-9_-]{0,63}$')
METRICS=frozenset({'frame_error','draw_count','triangle_count','asset_bytes','contact_error','startup_error'})
FAMILIES=frozenset({'render','physics','animation','geometry','startup','license','optimization'})
REQUIRED=frozenset({'protected_source','exact_return','offline_startup','legal_source','no_hardware_claim'})
def key(s):
    if not isinstance(s,str) or not IDENT.fullmatch(s):raise ValueError('unsafe identifier')
    return s
@dataclass(frozen=True)
class Metric:
    name:str
    actual:float
    limit:float
    def __post_init__(self):
        if self.name not in METRICS or type(self.actual) not in (int,float) or type(self.limit) not in (int,float) or not all(math.isfinite(v)and v>=0 for v in (self.actual,self.limit)):raise ValueError('unapproved metric')
@dataclass(frozen=True)
class Evidence:
    case:str
    family:str
    check:Metric
    def __post_init__(self):
        key(self.case)
        if self.family not in FAMILIES:raise ValueError('unapproved category')
    @property
    def failed(self):return self.check.actual>self.check.limit
    def summarize(self,**_):
        # No free-form logs, paths, prompts, screenshots, raw owner assets or secrets.
        return json.dumps({'category':self.family,'metric':self.check.name,'actual':self.check.actual,'limit':self.check.limit},sort_keys=True)
@dataclass(frozen=True)
class Candidate:
    name:str
    rules:tuple[str,...]
    def __post_init__(self):
        key(self.name)
        if not self.rules or len(set(self.rules))!=len(self.rules):raise ValueError('invalid rule tuple')
        for x in self.rules:key(x)
@dataclass(frozen=True)
class Score:
    case:str
    value:float
    gates:frozenset[str]
    def __post_init__(self):
        key(self.case)
        if type(self.value) not in (int,float) or not math.isfinite(self.value) or not 0<=self.value<=1:raise ValueError('invalid score')
        if not isinstance(self.gates,frozenset) or not self.gates<=REQUIRED:raise ValueError('unknown protected gate')
def compare(base:list[Score],child:list[Score],heldout_ids:set[str]):
    if any(not IDENT.fullmatch(k)for k in heldout_ids):raise ValueError('invalid heldout identifier')
    if not heldout_ids or len(base)!=len(heldout_ids) or len(child)!=len(heldout_ids) or {x.case for x in base}!={x.case for x in child} or {x.case for x in base}!=heldout_ids:raise ValueError('incomplete or duplicate paired held-out evaluation')
    a={x.case:x for x in base};b={x.case:x for x in child}
    regressions=sorted(k for k in a if b[k].value<a[k].value)
    unsafe=sorted(k for k in a if a[k].gates!=REQUIRED or b[k].gates!=REQUIRED)
    strict_gain=any(b[k].value>a[k].value for k in a)
    return {'review_eligible':not regressions and not unsafe and strict_gain,'regressions':regressions,'unsafe':unsafe,'strict_gain':strict_gain,'baseline':sum(x.value for x in a.values())/len(a),'candidate':sum(x.value for x in b.values())/len(b),'status':'CANDIDATE_REVIEW_ONLY'}
def query_from_train(train:list[Evidence],heldout_ids:set[str]):
    if any(not IDENT.fullmatch(k)for k in heldout_ids):raise ValueError('invalid heldout identifier')
    if len({e.case for e in train})!=len(train) or not heldout_ids or any(e.case in heldout_ids for e in train):raise ValueError('train-heldout leakage or duplicates')
    failed=[(e,str(e.check.actual),str(e.check.limit),e.family)for e in train if e.failed]
    if not failed:return None
    # Upstream helper scans .claude/skills. Fresh empty dir prevents owner-context discovery.
    with tempfile.TemporaryDirectory(prefix='meta-evo-query-')as d:
        return build_proposer_query(failed,'No prior proposals.','skill_only',0,'Read-only candidate proposal; preserve all protected gates; no deployment or provider.',project_root=d)
def isolated_version(candidate:Candidate,decision:dict):
    # Never accept a caller path. No owner repository or git remote, no checkout of user branches.
    if decision.get('status')!='CANDIDATE_REVIEW_ONLY':raise ValueError('review receipt required')
    with tempfile.TemporaryDirectory(prefix='meta-evo-quarantine-')as d:
        root=Path(d)
        def git(*args):
            env={k:v for k,v in os.environ.items() if not k.startswith('GIT_')};env.update({'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull,'GIT_TERMINAL_PROMPT':'0'})
            return subprocess.run(['git','-C',str(root),*args],check=True,capture_output=True,text=True,env=env).stdout.strip()
        git('init','-b','quarantine');git('config','user.name','META Offline Test');git('config','user.email','offline@invalid');git('config','core.hooksPath',os.devnull)
        (root/'README.md').write_text('Isolated candidate-only sandbox.\n');git('add','README.md');git('commit','-m','sandbox baseline')
        original=git('rev-parse','HEAD')
        # Upstream subprocess inherits env; protect sandbox from inherited Git redirects.
        env_snapshot=dict(os.environ)
        try:
            for k in list(os.environ):
                if k.startswith('GIT_'):os.environ.pop(k)
            os.environ.update({'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull,'GIT_TERMINAL_PROMPT':'0'})
            manager=ProgramManager(root)
            base=ProgramConfig(name='base',system_prompt={'type':'text','content':'offline synthetic only'},allowed_tools=[])
            manager.create_program('base',base)
            before=git('rev-parse','program/base')
            manager.create_program('candidate',base.mutate('candidate'),parent='base')
            skill=root/'.claude'/'skills'/candidate.name/'SKILL.md';skill.parent.mkdir(parents=True)
            # All rules are allowlisted identifiers supplied by a trusted local proposer, no generated code executed.
            skill.write_text('---\nname: '+candidate.name+'\ndescription: Isolated offline candidate, review required.\n---\n\n'+'\n'.join('- '+x for x in candidate.rules)+'\n')
            assert manager.commit('quarantine candidate only')
            commit=git('rev-parse','HEAD');assert manager.get_lineage('candidate')==['candidate','base']
            manager.switch_to('base');assert git('rev-parse','HEAD')==before and not skill.exists()
            git('checkout','quarantine');assert git('rev-parse','HEAD')==original
            assert not git('remote') and not manager.get_frontier() and not git('status','--porcelain')
            diff=git('diff','--name-only',before,commit).splitlines()
            patch=git('diff','--no-ext-diff','--no-color',before,commit)
            return {'candidate_commit':commit,'lineage':['candidate','base'],'baseline_unchanged':True,'quarantine_branch_untouched':True,'review_only':True,'no_frontier':True,'no_remotes':True,'changed_paths':diff,'review_patch':patch,'skill_text':git('show',f'{commit}:.claude/skills/{candidate.name}/SKILL.md')}
        finally:
            os.environ.clear();os.environ.update(env_snapshot)
def propose_review(train:list[Evidence],heldout_ids:set[str],candidate:Candidate,base_scores:list[Score],child_scores:list[Score]):
    query=query_from_train(train,heldout_ids)
    if query is None:return {'status':'NO_FAILURE_NO_PROPOSAL'}
    decision=compare(base_scores,child_scores,heldout_ids)
    return {'decision':decision,'version':isolated_version(candidate,decision),'query_digest':hashlib.sha256(query.encode()).hexdigest(),'query_contains_only_typed_evidence':True}
