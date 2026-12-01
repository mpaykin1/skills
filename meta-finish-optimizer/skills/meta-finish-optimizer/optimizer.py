"""Read-only META FINISH ledger diagnostics; no task claiming or writes."""
import argparse
import json
from collections import Counter, defaultdict
from datetime import datetime, timezone
import networkx as nx
from jsonschema import Draft202012Validator

SCHEMA = {"type":"object","required":["schema","revision","tasks"],"properties":{"schema":{"const":1},"revision":{"type":"integer","minimum":0},"tasks":{"type":"array","items":{"type":"object","required":["id","project","goal","status","priority","dependencies"],"properties":{"id":{"type":"string","minLength":1},"project":{"type":"string"},"goal":{"type":"string"},"status":{"enum":["discovered","ready","running","blocked","verify","done"]},"priority":{"type":"integer","minimum":0,"maximum":3},"dependencies":{"type":"array","items":{"type":"string"},"uniqueItems":True}}}}}}

def analyze(ledger, now=None):
    now = now or datetime.now(timezone.utc)
    errors = [f'{e.json_path}: {e.message}' for e in Draft202012Validator(SCHEMA).iter_errors(ledger)]
    if errors:
        return {"valid":False,"errors":errors,"ranking":[]}
    tasks=ledger['tasks']; counts=Counter(t['id'] for t in tasks)
    dup=sorted(i for i,n in counts.items() if n>1)
    if dup:
        return {"valid":False,"duplicate_ids":dup,"ranking":[]}
    by={t['id']:t for t in tasks}; graph=nx.DiGraph(); graph.add_nodes_from(by)
    missing=[]; uncertain_done=[]; leases=[]; duplicates=defaultdict(list)
    for i,t in by.items():
        duplicates[(t['project'].casefold(),' '.join(t['goal'].casefold().split()))].append(i)
        for d in t['dependencies']:
            if d not in by: missing.append([i,d])
            else: graph.add_edge(d,i)
        if t['status']=='done' and not (t.get('verification') and t.get('result') and t.get('acceptance')):
            uncertain_done.append(i)
        if t.get('leaseUntil') or t['status']=='running':
            try:
                until=datetime.fromisoformat(str(t.get('leaseUntil')).replace('Z','+00:00'))
                state='active' if until>now else 'expired_reconcile'
            except (ValueError,TypeError): state='unknown_reconcile'
            leases.append({'id':i,'state':state})
    # SCC detects every cyclic component without enumerating exponentially many cycles.
    cycles=[sorted(s) for s in nx.strongly_connected_components(graph) if len(s)>1 or any(graph.has_edge(i,i) for i in s)]
    cycle_ids={i for s in cycles for i in s}; blocked_ids={i for i,d in missing}|cycle_ids
    lease_ids={x['id'] for x in leases}; bad_done=set(uncertain_done)
    ranking=[]
    for i,t in by.items():
        if t['status']!='ready' or i in blocked_ids|lease_ids: continue
        if any(d not in by or by[d]['status']!='done' or d in bad_done|cycle_ids|lease_ids for d in t['dependencies']): continue
        ranking.append({'id':i,'priority':t['priority'],'impact':sum(by[j]['status']!='done' for j in nx.descendants(graph,i)),'updatedAt':t.get('updatedAt') or ''})
    ranking.sort(key=lambda t:(t['priority'],-t['impact'],t['updatedAt'],t['id']))
    return {'valid':not(missing or cycles),'revision':ledger['revision'],'total':len(tasks),'statuses':dict(Counter(t['status'] for t in tasks)),'missing_dependencies':missing,'cycles':cycles,'suspected_duplicate_goals':[v for v in duplicates.values() if len(v)>1],'done_missing_fields':uncertain_done,'leases_requiring_check':leases,'ranking':ranking,'critical_path_by_steps':nx.dag_longest_path(graph) if nx.is_directed_acyclic_graph(graph) else None,'note':'Candidate ranking only. Remote DONE proof, leases, sync and actual META FINISH ordering require fresh verification.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('ledger'); args=p.parse_args()
    with open(args.ledger,encoding='utf-8') as f: data=json.load(f)
    print(json.dumps(analyze(data),ensure_ascii=False,indent=2))
