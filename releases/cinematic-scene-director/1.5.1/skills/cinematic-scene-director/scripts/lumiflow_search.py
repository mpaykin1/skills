#!/usr/bin/env python3
"""Compare actual LumiFlow-authored rigs with the original, optimizing all equally."""
import argparse,json,subprocess,sys
from pathlib import Path
from optimize import feasible,score


def main():
    p=argparse.ArgumentParser();p.add_argument('--scene',type=Path,required=True);p.add_argument('--rigs',type=Path,required=True);p.add_argument('--focus',required=True);p.add_argument('--cameras',nargs='+',required=True);p.add_argument('--frames',nargs='+',type=int,default=[1]);p.add_argument('--validation-frames',nargs='+',type=int,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--budget',type=int,default=12);p.add_argument('--seed',type=int,default=17);p.add_argument('--blender',default='blender');p.add_argument('--blenderproc',default='blenderproc');a=p.parse_args()
    root=Path(__file__).resolve().parent;source=a.scene.resolve(strict=True);config=a.rigs.resolve(strict=True);rigs=json.loads(config.read_text());out=a.out.resolve()
    if not isinstance(rigs,list) or not 1<=len(rigs)<=8:raise ValueError('One to eight LumiFlow-authored rigs')
    for rig in rigs:
        if not rig.get('template') or not rig.get('release') or set(rig['roles'])!={'Key','Fill','Rim'}:raise ValueError('Require actual template provenance and mapped roles')
        rig['scene']=str((config.parent/rig['scene']).resolve(strict=True))
    out.mkdir(parents=True,exist_ok=False)
    def optimize(src,dest):
        subprocess.run([sys.executable,str(root/'optimize.py'),'--scene',str(src),'--focus',a.focus,'--cameras',*a.cameras,'--frames',*map(str,a.frames),'--validation-frames',*map(str,a.validation_frames),'--out',str(dest),'--budget',str(a.budget),'--seed',str(a.seed),'--blender',a.blender,'--blenderproc',a.blenderproc],check=True)
        d=json.loads((dest/'selection.json').read_text());k=d['selected'] or 'director';return d['validation'][k],(dest/'refined.blend' if d['selected'] else src)
    base,base_scene=optimize(source,out/'original-light');best=base;best_scene=base_scene;chosen=None
    for i,rig in enumerate(rigs):
        folder=out/f'rig-{i:02d}';folder.mkdir();candidate=folder/'directed.blend'
        subprocess.run([a.blender,'-b',str(source),'--disable-autoexec','--python-exit-code','1','--python',str(root/'import_lumiflow.py'),'--','--rig',rig['scene'],'--roles',json.dumps(rig['roles']),'--focus',a.focus,'--out',str(candidate)],check=True)
        rows,scene=optimize(candidate,folder/'lighting')
        if feasible(rows,base,base) and score(rows)>score(best)+.005:best,best_scene,chosen=rows,scene,i
    (out/'selected.json').write_text(json.dumps({'scene':str(best_scene),'rows':best,'rig_index':chosen,'source':str(source),'note':'Compared real render heuristics; artistic and gameplay checks remain necessary.'},allow_nan=False))
    print(best_scene)
if __name__=='__main__':main()
