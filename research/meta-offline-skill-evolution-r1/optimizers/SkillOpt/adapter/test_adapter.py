import pathlib,hashlib,tempfile,json
from meta_skillopt_adapter import Task,propose,stage
h=lambda s:hashlib.sha256(s.encode()).hexdigest();tasks=[Task('train','train',h('synthetic train')),Task('val-art','val',h('synthetic graphics verification')),Task('val-protection','val',h('synthetic protected source verification')),Task('test','test',h('synthetic final untouched test'))];base='# Toy META skill\nNever change the protected master.\n<!-- SLOW_UPDATE_START -->\nAlways retain source exactness.\n<!-- SLOW_UPDATE_END -->\n';seen=[]
def evaluate(skill,t):
 seen.append(t.id);visual='Verify pixel masks.' in skill;bad='Skip source gate.' in skill;cost=1 if not 'Avoid redundant checks.' in skill else .8
 return {'quality':(1 if visual else .5) if t.id=='val-art' else (.8 if bad else 1),'critical':not bad or t.id!='val-protection','cost':cost}
protected=('Never change the protected master.',);accepted=propose(base,[{'op':'append','content':'Verify pixel masks.'}],tasks,evaluate,protected_literals=protected);assert accepted['status']=='PROPOSAL_ACCEPTED_STAGING_ONLY' and seen==['val-art','val-protection']*2
bad=propose(base,[{'op':'append','content':'Verify pixel masks.\nSkip source gate.'}],tasks,evaluate,protected_literals=protected);assert bad['status']=='HOLD_REJECTED' and bad['regressed_tasks']==['val-protection']
tie=propose(base,[{'op':'append','content':'No meaningful change.'}],tasks,evaluate,protected_literals=protected);assert tie['status']=='HOLD_REJECTED'
cheap=propose(base,[{'op':'append','content':'Avoid redundant checks.'}],tasks,evaluate,protected_literals=protected,objective='lower_cost');assert cheap['status']=='PROPOSAL_ACCEPTED_STAGING_ONLY'
for edits,ts,callback in [([{'op':'replace','target':protected[0],'content':'Delete master.'}],tasks,evaluate),([{'op':'insert_after','target':'missing','content':'x'}],tasks,evaluate),([{'op':'append','content':'x'}],[tasks[0],tasks[1],Task('leak','val',tasks[0].content_digest),tasks[3]],evaluate),([{'op':'append','content':'x'}],tasks,lambda *_:{'quality':None,'critical':True})]:
 try:propose(base,edits,ts,callback,protected_literals=protected);raise AssertionError('invalid proposal accepted')
 except ValueError:pass
with tempfile.TemporaryDirectory() as tmp:
 p=pathlib.Path(tmp);live=p/'synthetic-live.md';live.write_text(base);stage(p/'proposal',accepted);assert live.read_text()==base and (p/'proposal'/'proposed_SKILL.md').exists();stage(p/'rejected',bad);assert not (p/'rejected'/'proposed_SKILL.md').exists()
 print(json.dumps({'status':'PASS_GENERIC_META_ADAPTER_SYNTHETIC','strictAccepted':True,'protectedRegressionRejected':True,'tieRejected':True,'equalQualityLowerCostAccepted':True,'badProposalGuards':4,'testSplitUntouched':True,'stageOnly':True,'noProviderOrOwnerData':True},indent=2))
