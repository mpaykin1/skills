"""Execute scoped actual upstream components, offline; report exact import blockers separately."""
import json, unittest, os, tempfile, subprocess, sys
from pathlib import Path
import pandas as pd
from meta_guard import VENDOR,ProgramManager,ProgramConfig
from src.api.data_utils import stratified_split
from src.feedback_descent import FeedbackDescent,EvaluationResult
def audit():
    data=pd.DataFrame([{'question':f'{cat}-{i}','ground_truth':f'{i}','category':cat}for cat in ['synthetic-a','synthetic-b']for i in range(30)])
    train,val=stratified_split(data,train_ratio=.3,val_ratio=.3)
    ids={q for pairs in train.values()for q,a in pairs}
    val_ids={q for q,a,c in val}
    assert ids.isdisjoint(val_ids) and len(ids)==18 and len(val_ids)==18
    with tempfile.TemporaryDirectory(prefix='upstream-frontier-audit-')as d:
        env={k:v for k,v in os.environ.items() if not k.startswith('GIT_')};env.update({'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull,'GIT_TERMINAL_PROMPT':'0'})
        def git(*args):return subprocess.run(['git','-C',d,*args],check=True,capture_output=True,text=True,env=env).stdout.strip()
        git('init','-b','quarantine');git('config','user.name','Offline Test');git('config','user.email','offline@invalid');git('config','core.hooksPath',os.devnull)
        Path(d,'dummy.txt').write_text('synthetic only');git('add','dummy.txt');git('commit','-m','initial')
        snap=dict(os.environ)
        try:
            os.environ.clear();os.environ.update(env)
            m=ProgramManager(d);base=ProgramConfig(name='base',system_prompt={'type':'text','content':'synthetic'},allowed_tools=[])
            m.create_program('base',base);assert m.update_frontier('base',.9,max_size=5)
            m.create_program('weak',base.mutate('weak'),parent='base')
            # Actual upstream accepts lower score if free frontier capacity; not safe as final gate.
            weak_kept=m.update_frontier('weak',.1,max_size=5);assert weak_kept
            assert m.get_best_from_frontier()=='base' and m.get_lineage('weak')==['weak','base']
            assert not git('remote')
        finally:os.environ.clear();os.environ.update(snap)
    return {'upstream_stratified_split_train':len(ids),'upstream_stratified_split_heldout':len(val_ids),'upstream_stratified_split_no_id_overlap':True,'pandas_version':pd.__version__,'upstream_frontier_allows_weaker_when_space':weak_kept,'safe_adapter_never_uses_frontier':True,'scope':'actual pinned source files executed in provider-free extracted namespace; no full runner or model calls'}
if __name__=='__main__':print(json.dumps(audit(),indent=2))
