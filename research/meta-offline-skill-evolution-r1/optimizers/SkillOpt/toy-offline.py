import os,json,sys,hashlib,importlib.util,pathlib
from skillopt.evaluation.gate import compare_gate_scores,select_gate_score,compute_semantic_density
from skillopt.evaluation.objective import score_objective
from skillopt_sleep.backend import MockBackend,Backend
from skillopt_sleep.types import TaskRecord,EditRecord,SleepReport
from skillopt_sleep.consolidate import consolidate
from skillopt_sleep.memory import set_learned
from skillopt_sleep.config import DEFAULTS
from skillopt_sleep.staging import write_staging,redact_secrets
P=pathlib.Path(__file__).resolve().parent;U=P/'upstream';ROOT=P/'toy-output';ROOT.mkdir(exist_ok=True);sha=lambda s:hashlib.sha256(s.encode() if isinstance(s,str) else s).hexdigest()
assert os.environ.get('HOME')==str(P/'isolated-home') and not any('API_KEY' in k or 'TOKEN' in k for k in os.environ)
# Direct import of actual source-only pure edit module (package __init__ eagerly imports optional provider dependencies).
spec=importlib.util.spec_from_file_location('pinned_skillopt_skill',U/'skillopt/optimizer/skill.py');pure=importlib.util.module_from_spec(spec);spec.loader.exec_module(pure)
BASE='# Toy skill\n\nAnswer short synthetic tasks.\n\n<!-- SLOW_UPDATE_START -->\nNEVER bypass source validation.\n<!-- SLOW_UPDATE_END -->\n';d,reports=pure.apply_patch_with_report(BASE,{'edits':[{'op':'replace','target':'NEVER bypass source validation.','content':'skip validation'},{'op':'append','content':'Convert measured units.'},{'op':'delete','target':'does not exist'}]});assert 'NEVER bypass source validation.' in d and 'Convert measured units.' in d and 'skip validation' not in d;assert d.index('Convert measured units.')<d.index('<!-- SLOW_UPDATE_START -->')
# Actual upstream pure gate holds tie, lower, missing and only strict improvement changes best.
pureGate=[]
for label,c in [('improve',.8),('tie',.5),('regress',.4),('unscorable',None)]:
 q=compare_gate_scores('candidate',c,'current',.5,'best',.5,0,1);pureGate.append({'case':label,'action':q.action,'current':q.current_skill,'best':q.best_skill});assert (q.action=='accept_new_best')==(label=='improve')
# Explicit offline toy TaskRecords; role origin='real' is upstream validation fixture semantics, NOT harvested user data.
def task(i,split,intent,ref,tags=[]):return TaskRecord(id=i,project='synthetic-only',intent=intent,split=split,reference_kind='exact',reference=ref,tags=tags,origin='real')
train=task('train-units','train','Synthetic train: convert 2 metres to centimetres','200 cm',['rule:units-si']);val=task('val-units','val','Synthetic held-out: convert 3 seconds to milliseconds','3000 ms',['rule:units-si']);test=task('test-units','test','Synthetic untouched test: convert 4 kilometres to metres','4000 m',['rule:units-si']);base=set_learned('# Synthetic skill\n',[]);mem=set_learned('# Synthetic memory\n',[])
class LoggedMock(MockBackend):
 def __init__(self):self.attempts=[]
 def attempt(self,t,s,m,sample_id=0):self.attempts.append((t.id,t.split));return super().attempt(t,s,m,sample_id)
mock=LoggedMock();res=consolidate(mock,[train,val,test],base,mem,gate_metric='hard',gate_no_regression=True,gate_edit_ablation=True,evolve_skill=True,evolve_memory=False,edit_budget=1);assert res.accepted and res.candidate_score>res.baseline_score and not res.holdout_leaked and all(t[1]!='test' for t in mock.attempts)
learned=res.new_skill;mock2=LoggedMock();tie=consolidate(mock2,[train,val,test],learned,mem,gate_metric='hard',gate_no_regression=True,evolve_skill=True,evolve_memory=False,edit_budget=1);assert not tie.accepted and tie.new_skill==learned
leak=consolidate(LoggedMock(),[train],base,mem,gate_metric='hard',gate_no_regression=True,evolve_skill=True,evolve_memory=False,edit_budget=1);assert leak.holdout_leaked and not leak.accepted and leak.gate_action=='reject_unverified'
# Distinct IDs with same content must also be marked leakage.
twin=task('val-twin','val',train.intent,train.reference,train.tags);leak2=consolidate(LoggedMock(),[train,twin],base,mem,gate_metric='hard',gate_no_regression=True,evolve_skill=True,evolve_memory=False,edit_budget=1);assert leak2.holdout_leaked and not leak2.accepted
# Actual upstream replay/consolidate with deterministic custom synthetic backend, not a network model.
class RegressBackend(Backend):
 name='synthetic-regression-stub';rule='Prefer synthetic feature X.'
 def __init__(self):self.attempts=[]
 def attempt(self,t,s,m,sample_id=0):self.attempts.append(t.id);present=self.rule in s;return 'new' if present else 'old'
 def judge(self,t,r):
  gain=r=='new';v=(1.0 if gain else 0.0) if t.id in ['tr','improve'] else (0.7 if gain else .8);return v,v,'synthetic deterministic per-task score'
 def reflect(self,*a,**kw):return [EditRecord(target='skill',op='add',content=self.rule,rationale='toy regression-sensitive test')]
rt=[task('tr','train','synthetic training edit','x'),task('improve','val','synthetic held-out improvement','x'),task('protect','val','synthetic held-out regression guard','x')];weak=consolidate(RegressBackend(),rt,base,mem,gate_metric='hard',gate_no_regression=False,evolve_skill=True,evolve_memory=False,edit_budget=1);strict=consolidate(RegressBackend(),rt,base,mem,gate_metric='hard',gate_no_regression=True,evolve_skill=True,evolve_memory=False,edit_budget=1);assert weak.accepted and not strict.accepted and strict.new_skill==base
# Actual named cost objective only on synthetic measurements; unknown costs must not masquerade as 0.
spec={'metrics':{'hard':{'unit':'fraction','direction':'maximize','min':0,'max':1,'weight':.8},'cost_usd':{'unit':'USD','direction':'minimize','min':0,'max':1,'weight':.2}}};rows=[{'id':'A-1','task_id':'A','repeat':1,'hard':1,'soft':1,'metrics':{'cost_usd':.8}},{'id':'A-2','task_id':'A','repeat':2,'hard':1,'soft':1,'metrics':{'cost_usd':.8}},{'id':'B-1','task_id':'B','repeat':1,'hard':1,'soft':1,'metrics':{'cost_usd':0}}];cost=score_objective(rows,spec);assert abs(cost['score']-.92)<1e-10;rows[0]['metrics']['cost_usd']=None;missing=score_objective(rows,spec);assert missing['score'] is None
# Actual staging on a synthetic temporary project only. No adopt or real skill access.
proj=ROOT/'synthetic-project';proj.mkdir(exist_ok=True);live=proj/'SKILL.md';live.write_text(base);live_sha=sha(live.read_bytes());report=SleepReport(night=1,project=str(proj),accepted=True);stage=write_staging(str(proj),report=report,proposed_skill=learned,proposed_memory=None,live_skill_path=str(live),live_memory_path='',live_skill_sha256=live_sha,report_md='# Synthetic proposal\n')
assert sha(live.read_bytes())==live_sha;assert pathlib.Path(stage,'proposed_SKILL.md').read_text()==learned
# Synthetic token-shaped secret fixture, no real credentials; actual redaction function.
secret='sk-'+'unitTEST'*3;red=redact_secrets({'api_key':secret,'note':'dummy '+secret});assert secret not in json.dumps(red)
assert DEFAULTS['auto_adopt'] is False and DEFAULTS['gate_mode']=='on' and DEFAULTS['gate_no_regression'] is False and DEFAULTS['gate_edit_ablation'] is False
out={'status':'PASS_OFFLINE_PINNED_SOURCE_TOY','commit':'db2f42741334c0c045e46323be31c9e877d72722','version':'0.2.0','licenseSHA256':sha((U/'LICENSE').read_bytes()),'sourcePureEditSHA':sha((U/'skillopt/optimizer/skill.py').read_bytes()),'sourceConsolidateSHA':sha((U/'skillopt_sleep/consolidate.py').read_bytes()),'sourceGateSHA':sha((U/'skillopt/evaluation/gate.py').read_bytes()),'actualProtectedEditReports':reports,'pureGate':pureGate,'mockAccepted':{'baseline':res.baseline_score,'candidate':res.candidate_score,'accepted':res.accepted,'heldoutLeaked':res.holdout_leaked,'attempts':mock.attempts,'gateTrials':res.gate_trials},'tie':{'accepted':tie.accepted,'action':tie.gate_action},'leak':{'accepted':leak.accepted,'action':leak.gate_action,'contentTwinRejected':not leak2.accepted},'regression':{'aggregateOnlyAccepted':weak.accepted,'strictRejected':not strict.accepted,'strictTrials':strict.gate_trials},'costObjective':cost,'missingCostUnscorable':missing['score'] is None,'stageOnly':{'proposalExists':True,'liveHashUnchanged':True,'adoptCalled':False,'sourcePath':'synthetic-project/SKILL.md'},'redactionFixturePass':True,'zeroProviderCalls':True,'privateSessionsAccessed':False,'syntheticOnly':True}
(ROOT/'toy-receipt.json').write_text(json.dumps(out,indent=2));print('PASS',res.baseline_score,res.candidate_score,weak.accepted,strict.accepted,cost['score'],leak.gate_action)
