"""Blender-side immutable snapshot / checked layout application."""
import argparse,json,sys,math
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--plan',type=Path,required=True);p.add_argument('--focus',required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--apply',type=Path);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);s=bpy.context.scene
plan=json.loads(a.plan.read_text()); allowed=plan['objects'];f=s.objects.get(a.focus)
if not f or f.type!='MESH' or a.focus in allowed or not allowed:raise ValueError('Require protected focal mesh and nonempty explicit object list')
def box(o):
    v=[o.matrix_world@Vector(c) for c in o.bound_box];return [[min(p[i] for p in v) for i in range(3)],[max(p[i] for p in v) for i in range(3)]]
def overlap(a,b):return all(a[0][i]<b[1][i]-1e-5 and a[1][i]>b[0][i]+1e-5 for i in range(3))
def inside(a,b):return all(a[0][i]>=b[0][i]-1e-5 and a[1][i]<=b[1][i]+1e-5 for i in range(3))
def validbox(v):return len(v)==2 and all(len(x)==3 and all(math.isfinite(t) for t in x) for x in v) and all(x<=y for x,y in zip(*v))
keep=plan['keepouts'];assert all(validbox(k) for k in keep)
for name,q in allowed.items():
    o=s.objects.get(name)
    if not o or o.type!='MESH' or o.parent or o.children or o.animation_data or o.constraints or o.rigid_body or o.modifiers or o.library or o.override_library or o.data.shape_keys:raise ValueError('Unsafe movable '+name)
    if not validbox(q['region']) or not all(len(v)==2 and all(math.isfinite(x) for x in v) for v in q['offsets']):raise ValueError('Bad region or offsets')
fixed={o.name:box(o) for o in s.objects if o.type=='MESH' and o.name not in allowed}
# Keep lights and both gameplay and preview cameras unchanged.
if a.out.exists():raise FileExistsError(a.out)
if not a.apply:
    result={'fixed':fixed,'keepouts':keep,'objects':{}}
    for name,q in allowed.items():
        o=s.objects[name];b=box(o);positions=[]
        for dx,dy in [[0,0],*q['offsets']]:
            d=[dx,dy,0];bb=[[v[i]+d[i] for i in range(3)] for v in b]
            if not inside(bb,q['region']) or any(overlap(bb,k) for k in [*fixed.values(),*keep]):continue
            if any(x['offset']==d for x in positions):continue
            pref=q.get('preferred_offset',[0,0]);cost=math.hypot(dx-pref[0],dy-pref[1])+.15*math.hypot(dx,dy)
            positions.append({'offset':d,'bounds':bb,'cost':round(1000*cost)})
        if not positions:raise RuntimeError('No safe position for '+name)
        result['objects'][name]=positions
    a.out.write_text(json.dumps(result,allow_nan=False))
else:
    chosen=json.loads(a.apply.read_text());assert set(chosen)==set(allowed)
    for name,d in chosen.items():
        q=allowed[name];assert d[2]==0 and d[:2] in [[0,0],*q['offsets']]
        s.objects[name].location+=Vector(d)
    bpy.context.view_layer.update(); moved={n:box(s.objects[n]) for n in allowed}
    for n,b in moved.items():
        if not inside(b,allowed[n]['region']) or any(overlap(b,k) for k in [*fixed.values(),*keep,*[x for j,x in moved.items() if j!=n]]):raise RuntimeError('Unsafe evaluated placement '+n)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out.resolve()))
