import argparse, json
from pathlib import Path
import core
import hb
import advanced

def read(p):
    if p.stat().st_size>16_000_000: raise ValueError('input exceeds 16 MB')
    return json.loads(p.read_text(encoding='utf-8'))

def run(plan,manifest):
    if plan.get('status')!='CONTRACT_VALID_RUNTIME_UNVERIFIED': raise ValueError('actual Ajv plan required')
    for k in ('game','revision','contractHash'):
        if not plan.get(k) or plan[k]!=manifest.get(k): raise ValueError('identity mismatch '+k)
    cases={(c['contractId'],c['scenarioId']):c for c in plan['cases']}
    categories={'mesh':{'animation','rendering','physics'},'patch':{'rendering','physics'},
        'support':{'physics','world'},'motion':{'animation','physics','npc'},'grid':{'diversity','world'},'shape':{'typography','ui'},
        'planar_patch':{'physics','rendering'},'silhouette':{'animation','rendering'},'intercept':{'npc','physics','animation'},'nonplanar_patch':{'physics','rendering'},'surface_distance':{'physics','rendering','animation'},'ballistic':{'npc','physics','animation'}}
    jobs=manifest['jobs']
    if not 1<=len(jobs)<=128: raise ValueError('job count out of range')
    results=[]; seen=set()
    for j in jobs:
        if j['id'] in seen: raise ValueError('duplicate job')
        seen.add(j['id'])
        case=cases.get((j['contractId'],j['scenarioId'])); kind=j['kind']
        if not case or kind not in categories or case['category'] not in categories[kind] or not j.get('source'):
            raise ValueError('unknown scenario/category/source')
        d=j['data']
        if kind=='mesh': r=core.mesh_audit(d['vertices'],d['faces'],d['attachments'],d['tolerance'])
        elif kind=='patch':
            if d.get('geometryOnlyApproved') is not True: raise ValueError('explicit geometry-only approval required')
            r=core.repair_triangle(d['vertices'],d['faces'],d['approved_loop'],d['max_area'])
        elif kind=='support': r=core.support(d['points'],d['ground'],d['com'],d['tolerance'],d['stable_required'])
        elif kind=='motion': r=core.trajectory(d['times'],d['positions'],d.get('target'))
        elif kind=='grid':
            r=core.constrained_grid(d['width'],d['height'],d['tiles'],{k:{tuple(p) for p in v} for k,v in d['adjacency'].items()},
                {(x,y):t for x,y,t in d['fixed']},set(d['walkable']),tuple(d['start']),tuple(d['goal']),d['seed'],d.get('budget',10000))
        elif kind=='planar_patch':
            if d.get('geometryOnlyApproved') is not True: raise ValueError('explicit geometry-only approval required')
            r=advanced.planar_patch(d['vertices'],d['faces'],d['loop'],d['tolerance'],d['max_area'])
        elif kind=='silhouette': r=advanced.silhouette(d['alpha'],d['threshold'],d['min_pixels'])
        elif kind=='intercept': r=advanced.intercept(d['times'],d['layers'],d['target'],d['obstacles'],d['radius'],d['speed'],d['accel'],d['initial_velocity'],d['reach'],d.get('budget',100000))
        elif kind=='nonplanar_patch':
            import native
            if d.get('geometryOnlyApproved') is not True: raise ValueError('explicit geometry-only approval required')
            r=native.patch(d['vertices'],d['faces'],d['loop'],d['max_radius'],d['max_area'])
        elif kind=='surface_distance':
            import native
            r=native.clearance(d['vertices'],d['faces'],d['points'])
        elif kind=='ballistic':
            import native
            r=native.ballistic(d['origin'],d['target'],d['target_velocity'],d['gravity'],d['speed_limit'],d['durations'],d['min_up'])
        else:
            if d.get('licenseApproved') is not True: raise ValueError('font permission required')
            r=hb.compare(d['source'],d['candidate'],d['samples'])
        results.append({'id':j['id'],'kind':kind,'contractId':j['contractId'],'scenarioId':j['scenarioId'],'source':j['source'],'result':r})
    return {**{k:plan[k] for k in ('game','revision','contractHash')},'status':'CPU_CANDIDATES_RUNTIME_UNVERIFIED','results':results}
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('plan',type=Path); p.add_argument('manifest',type=Path); a=p.parse_args()
    print(json.dumps(run(read(a.plan),read(a.manifest)),ensure_ascii=False))
