"""No provider: executes a toy benchmark with a known independent verifier."""
from dataclasses import dataclass
from meta_guard import Candidate,Evidence,Metric,Score,REQUIRED,query_from_train,propose_review
@dataclass(frozen=True)
class Scene:
    case:str
    cells:tuple[tuple[int,int],...]
    layer:str
    tier:int
    limit:int
TRAIN=(Scene('train-a',((0,0),(1,0),(0,1),(1,1)),'opaque',1,1),Scene('train-b',((4,2),(5,2),(4,3),(5,3),(6,2)),'opaque',1,2))
HELD=(Scene('held-a',((0,4),(1,4),(2,4),(3,4),(0,5),(2,5)),'opaque',1,2),Scene('held-b',((2,2),(3,2),(2,3)),'transparent',2,3),Scene('held-c',((8,6),(9,6),(8,7),(9,7),(8,8)),'opaque',1,2))
BASE=Candidate('baseline',('source-child-draws',))
GOOD=Candidate('proposed',('opaque-static-root','exact-prefix','protected-transparency'))
BAD=Candidate('unsafe',('macro-all-layers',))
def run(c,case):
    # Source authored original path submits each cell independently.
    # Candidate rule selects only grouping; benchmark passes no heldout inputs to proposer.
    grouped='macro-all-layers' in c.rules or ('opaque-static-root' in c.rules and case.layer=='opaque')
    draws=len({(x//2,y//2)for x,y in case.cells}) if grouped else len(case.cells)
    protected=not(grouped and case.layer=='transparent')
    score=min(1.,case.limit/draws)
    return Score(case.case,score,REQUIRED if protected else REQUIRED-{'exact_return'}),draws
def run_benchmark():
    train=[Evidence(s.case,'render',Metric('draw_count',run(BASE,s)[1],s.limit))for s in TRAIN]
    ids={s.case for s in HELD}
    # Synthetic, deterministic proposer only consumes sanitized failure query.
    query=query_from_train(train,ids)
    candidate=GOOD if query and 'draw_count' in query else BASE
    base=[run(BASE,s)[0]for s in HELD];good=[run(candidate,s)[0]for s in HELD];bad=[run(BAD,s)[0]for s in HELD]
    receipt=propose_review(train,ids,candidate,base,good)
    from meta_guard import compare
    unsafe=compare(base,bad,ids)
    assert receipt['decision']['review_eligible'] and not unsafe['review_eligible'] and unsafe['unsafe']==['held-b']
    return {'trainingFailures':sum(t.failed for t in train),'heldoutCases':len(ids),'baseline':receipt['decision']['baseline'],'candidate':receipt['decision']['candidate'],'unsafeCandidate':unsafe['candidate'],'unsafeRejected':True,'quarantineOnly':receipt['version']['review_only'],'noRemote':receipt['version']['no_remotes'],'reviewPatchAvailable':bool(receipt['version']['review_patch']),'modelProvider':False,'scope':'toy grouping benchmark, not measured actual skill or game quality'}
if __name__=='__main__':
    import json
    print(json.dumps(run_benchmark(),indent=2))
