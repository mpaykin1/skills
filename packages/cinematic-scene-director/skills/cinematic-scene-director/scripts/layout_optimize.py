#!/usr/bin/env python3
"""OR-Tools discrete layout -> real BlenderProc/Nevergrad -> held-out comparison."""
import argparse,json,subprocess,sys,math
from pathlib import Path
from ortools.sat.python import cp_model
from optimize import feasible,score

def overlap(a,b):return all(a[0][i]<b[1][i]-1e-5 and a[1][i]>b[0][i]+1e-5 for i in range(3))
def layouts(snapshot,count,seed,seconds):
    options=snapshot['objects'];names=sorted(options);model=cp_model.CpModel()
    x={n:[model.new_bool_var(f'{n}:{i}') for i in range(len(options[n]))] for n in names}
    for v in x.values():model.add_exactly_one(v)
    for i,n in enumerate(names):
        for m in names[i+1:]:
            for j,a in enumerate(options[n]):
                for k,b in enumerate(options[m]):
                    if overlap(a['bounds'],b['bounds']):model.add(x[n][j]+x[m][k]<=1)
    model.minimize(sum(v*c['cost'] for n in names for v,c in zip(x[n],options[n])))
    solver=cp_model.CpSolver();solver.parameters.num_search_workers=1;solver.parameters.random_seed=seed;solver.parameters.max_time_in_seconds=seconds
    for _ in range(count+1):
        status=solver.solve(model)
        if status not in (cp_model.OPTIMAL,cp_model.FEASIBLE):break
        chosen={n:next(i for i,v in enumerate(x[n]) if solver.value(v)) for n in names}
        model.add(sum(x[n][i] for n,i in chosen.items())<=len(names)-1)
        result={n:options[n][i]['offset'] for n,i in chosen.items()}
        if any(any(v) for v in result.values()):yield result

def main():
    p=argparse.ArgumentParser();p.add_argument('--scene',type=Path,required=True);p.add_argument('--plan',type=Path,required=True);p.add_argument('--lumiflow-rigs',type=Path);p.add_argument('--focus',required=True);p.add_argument('--cameras',nargs='+',required=True);p.add_argument('--frames',nargs='+',type=int,default=[1]);p.add_argument('--validation-frames',nargs='+',type=int,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--layouts',type=int,default=3);p.add_argument('--budget',type=int,default=12);p.add_argument('--seed',type=int,default=17);p.add_argument('--seconds',type=float,default=10);p.add_argument('--blender',default='blender');p.add_argument('--blenderproc',default='blenderproc');a=p.parse_args()
    if not 1<=a.layouts<=10 or a.seconds<=0 or a.budget<1:p.error('Invalid budget')
    root=Path(__file__).resolve().parent;out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);scene=a.scene.resolve(strict=True);plan=a.plan.resolve(strict=True)
    def blender(src,dest,apply=None):
        cmd=[a.blender,'-b',str(src),'--python-exit-code','1','--python',str(root/'layout_scene.py'),'--','--focus',a.focus,'--plan',str(plan),'--out',str(dest)]
        if apply:cmd+=['--apply',str(apply)]
        subprocess.run(cmd,check=True)
    def optimize(src,dest):
        if a.lumiflow_rigs:
            subprocess.run([sys.executable,str(root/'lumiflow_search.py'),'--scene',str(src),'--rigs',str(a.lumiflow_rigs.resolve(strict=True)),'--focus',a.focus,'--cameras',*a.cameras,'--frames',*map(str,a.frames),'--validation-frames',*map(str,a.validation_frames),'--out',str(dest),'--budget',str(a.budget),'--seed',str(a.seed),'--blender',a.blender,'--blenderproc',a.blenderproc],check=True)
            result=json.loads((dest/'selected.json').read_text());return result['rows'],Path(result['scene'])
        subprocess.run([sys.executable,str(root/'optimize.py'),'--scene',str(src),'--focus',a.focus,'--cameras',*a.cameras,'--frames',*map(str,a.frames),'--validation-frames',*map(str,a.validation_frames),'--out',str(dest),'--budget',str(a.budget),'--seed',str(a.seed),'--blender',a.blender,'--blenderproc',a.blenderproc],check=True)
        d=json.loads((dest/'selection.json').read_text());k=d['selected'] or 'director';return d['validation'][k],(dest/'refined.blend' if d['selected'] else src)
    snap=out/'layout-input.json';blender(scene,snap);base,base_scene=optimize(scene,out/'original-light');best=base;best_scene=base_scene
    for i,offsets in enumerate(layouts(json.loads(snap.read_text()),a.layouts,a.seed,a.seconds)):
        dest=out/f'layout-{i:02d}';dest.mkdir();r=dest/'offsets.json';r.write_text(json.dumps(offsets));src=dest/'layout.blend';blender(scene,src,r)
        rows,candidate=optimize(src,dest/'lighting')
        if feasible(rows,base,base) and score(rows)>score(best)+.005:best,best_scene=rows,candidate
    # Return reference, never overwrite authored project. Keep assets external to original .blend resolvable.
    (out/'selected.json').write_text(json.dumps({'scene':str(best_scene),'original':str(scene),'note':'Heuristic selection only; visually inspect and independently verify navigation and supports before shipping.'}))
    print(best_scene)
if __name__=='__main__':main()
