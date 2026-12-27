"""Execute real comparison and negative controls on host-provided model/render receipts."""
import json, sys, copy
from pathlib import Path
from bloodshot_measure import run_measure,make_adapter
def main():
    exe,root,dispatcher,lib=map(Path,sys.argv[1:])
    root=root.resolve(); exe=exe.resolve()
    m=json.loads((root/'candidate.json').read_text())
    bad=json.loads((root/'negative.json').read_text())
    assert run_measure(exe,m,root,root/'test-positive.json')['exact_compared_frames']
    assert run_measure(exe,bad,root,root/'test-negative.json')['status']=='HOLD_VISUAL_REVIEW'
    mutants=[]
    a=copy.deepcopy(m);a['views'][0]['reference']['sha256']='0'*64;mutants.append(a)
    a=copy.deepcopy(m);a['views'].pop();mutants.append(a)
    a=copy.deepcopy(m);a['candidate']['sha256']='0'*64;mutants.append(a)
    a=copy.deepcopy(m);a['executable_sha256']='0'*64;mutants.append(a)
    a=copy.deepcopy(m);a['views'][0]['candidate']=a['views'][0]['reference'];mutants.append(a)
    for i,x in enumerate(mutants):
        try: run_measure(exe,x,root,root/f'test-invalid-{i}.json')
        except (ValueError,FileNotFoundError): pass
        else: raise AssertionError('invalid manifest accepted')
    sys.path.insert(0,str(dispatcher.resolve().parent))
    from dispatcher import dispatch
    adapter=make_adapter(exe,root,m,root/'dispatcher-measure.json')
    state=dispatch({'staging':str(root),'asset_id':'foundry-109'}, {'bloodshot-visual-measure':'0.1.1'}, {'bloodshot-visual-measure':adapter},lib,'foundry-109-bloodshot',1)
    assert state['jobs']['bloodshot-visual-evidence']['status']=='saved_local'
    print(json.dumps({'positive':1,'negative':1,'invalid_rejected':len(mutants),'dispatcher_saved':True,'status':'8 checks passed (not release)'}))
if __name__=='__main__':main()
