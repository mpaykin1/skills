#!/usr/bin/env python3
"""CPU-side integrity gate for the 13-bone inferred-volume model contract.

This validates exported geometry/pose/contact data. It does not claim to prove
shader execution; a real browser trace and rendered-frame review are separate.
"""
import argparse, json, math, sys
from pathlib import Path

def check_ground_contract(model, world_height=1.0, floor_tolerance_world=.01):
    """Check normalized mesh floor/height and a no-slip foot-cycle invariant."""
    positions=model.get('positions',[]); scale=float(model.get('positionScale',1.0))
    if not math.isfinite(world_height) or world_height<=0:
        raise ValueError('world_height must be a positive scene-space height')
    if not math.isfinite(floor_tolerance_world) or floor_tolerance_world<0:
        raise ValueError('floor_tolerance_world must be non-negative')
    if len(positions)%3 or not positions:
        raise ValueError('positions must contain xyz triples')
    ys=[float(positions[i])*scale for i in range(1,len(positions),3)]
    ymin,ymax=min(ys),max(ys)
    norm_tol=floor_tolerance_world/world_height
    failures=[]
    if abs(ymin)>norm_tol:
        failures.append(f'normalized geometry floor {ymin:.4f} differs from zero by more than {norm_tol:.4f} (world tolerance {floor_tolerance_world:g}/{world_height:g})')
    if abs(ymax-1.0)>norm_tol:
        failures.append(f'normalized geometry height {ymax-ymin:.4f} differs from unit height by more than {norm_tol:.4f} (world tolerance {floor_tolerance_world:g}/{world_height:g})')
    feet=model.get('footBones',[]); run=model.get('poses',{}).get('run',[])
    stride=float(model.get('strideBodyHeights',0.0))
    if not feet or len(run)<2 or stride<=0:
        return failures+['grounding requires foot bones, at least two run poses, and positive normalized stride']
    for bi,bone in enumerate(feet):
        clearance=float(bone.get('clearance',float('nan')))
        if not math.isfinite(clearance) or clearance<=0:
            failures.append(f"foot {bone.get('chain',bi)} has no positive sole clearance from the source mesh")
    # Per-pose contact coordinates are the authored sole point in model space.
    # While planted, local z must counter the root's stride travel.
    pairs_checked=0
    for i,a in enumerate(run):
        b=run[(i+1)%len(run)]
        pa=float(a.get('phase',i/len(run))); pb=float(b.get('phase',(i+1)/len(run)))
        if i==len(run)-1: pb+=1.0
        active_a=set(a.get('contacts',[]));active_b=set(b.get('contacts',[]))
        ca=a.get('footContacts',[]);cb=b.get('footContacts',[])
        for fi,foot in enumerate(feet):
            chain=int(foot['chain'])
            if chain not in active_a or chain not in active_b: continue
            if fi>=len(ca) or fi>=len(cb):
                failures.append(f'foot {chain} is planted without an authored source contact point');continue
            if abs(float(ca[fi][1]))>norm_tol or abs(float(cb[fi][1]))>norm_tol:
                failures.append(f'planted foot {chain} contact is not on the canonical floor within world tolerance');continue
            za=float(ca[fi][2])+stride*pa;zb=float(cb[fi][2])+stride*pb
            drift=abs(zb-za);pairs_checked+=1
            if drift>norm_tol:
                failures.append(f'planted foot {chain} slips {drift:.4f} normalized units per sample (world tolerance {floor_tolerance_world:g}/{world_height:g})')
    if not pairs_checked:
        failures.append('no adjacent planted-foot pair was available for source-cycle slip validation')
    return failures

def validate(model, world_height=1.0, floor_tolerance_world=.01):
    failures=[]
    n=int(model.get('vertexCount',0))
    positions=model.get('positions',[]); normals=model.get('normals',[])
    indices=model.get('indices',[]); si=model.get('skinIndices',[]); sw=model.get('skinWeights',[])
    if n<1 or len(positions)!=n*3 or len(normals)!=n*3 or len(si)!=n*4 or len(sw)!=n*4:
        raise ValueError('vertex, normal, skin index, and weight arrays must match vertexCount')
    if len(indices)%3 or any(not isinstance(i,int) or i<0 or i>=n for i in indices):
        failures.append('triangle indices are invalid')
    for vi in range(n):
        weights=[float(x) for x in sw[vi*4:vi*4+4]]
        bones=si[vi*4:vi*4+4]
        if any(not math.isfinite(w) or w<0 or w>1 for w in weights) or abs(sum(weights)-1)>0.002:
            failures.append(f'vertex {vi} skin weights are invalid or do not sum to one'); break
        if any(not isinstance(b,int) or b<0 or b>=13 for b in bones):
            failures.append(f'vertex {vi} references a bone outside the 13-matrix shader palette'); break
    foot_bones=model.get('footBones',[]); rest=model.get('restBones',[]); poses=model.get('poses',{})
    if len(rest)!=8:
        raise ValueError('four two-segment limb chains are required')
    if len(foot_bones) not in (2,4):
        failures.append('expected two biped feet or four quadruped feet; foot geometry is missing')
    seen=set()
    for fb in foot_bones:
        chain=int(fb['chain']); index=int(fb['index']); rest_ankle=fb['rest'][0]
        if chain in seen or not 0<=chain<4 or not 9<=index<13:
            failures.append('foot bone has duplicate chain or is outside reserved indices 9..12'); continue
        seen.add(chain)
        expected=rest[chain*2+1][1]
        if max(abs(float(a)-float(b)) for a,b in zip(rest_ankle,expected))>1e-5:
            failures.append(f'foot bone {chain} rest origin differs from its ankle joint')
        clearance=float(fb['clearance']); offset=fb['contactOffset']
        if not math.isfinite(clearance) or abs(clearance+float(offset[1])-.002)>.003:
            failures.append(f'foot bone {chain} sole offset/clearance is inconsistent with the source mesh')
    if not all(act in poses and len(poses[act])>=3 for act in ('run',)):
        raise ValueError('at least three authored run poses are required')
    for pi,pose in enumerate(poses['run']):
        contacts=pose.get('footContacts',[]); joints=pose.get('joints',[])
        if len(contacts)!=len(foot_bones) or len(joints)!=4:
            failures.append(f'run pose {pi} lacks explicit contact point for each foot bone'); continue
        for ci,fb in enumerate(foot_bones):
            chain=int(fb['chain']); ankle=joints[chain][2]; off=fb['contactOffset']
            expected=[float(ankle[k])+float(off[k]) for k in range(3)]
            if max(abs(float(a)-b) for a,b in zip(contacts[ci],expected))>.003:
                failures.append(f'run pose {pi} foot {chain} contact does not match ankle plus sole offset')
    failures.extend(check_ground_contract(model,world_height,floor_tolerance_world))
    return {'status':'FAIL' if failures else 'PASS','vertices':n,'triangles':len(indices)//3,
            'footBones':len(foot_bones),'runPoses':len(poses['run']),'failures':failures,
            'worldHeight':world_height,'floorToleranceWorld':floor_tolerance_world,
            'scope':'CPU model integrity only; GPU rendered behavior remains unverified'}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('model',type=Path);p.add_argument('--world-height',type=float,required=True,help='actual configured world-space model height');p.add_argument('--floor-tolerance-world',type=float,default=.01);a=p.parse_args()
    try:
        result=validate(json.loads(a.model.read_text(encoding='utf-8')),a.world_height,a.floor_tolerance_world);print(json.dumps(result,indent=2));return 0 if result['status']=='PASS' else 1
    except (OSError,ValueError,KeyError,TypeError,json.JSONDecodeError) as e:
        print(json.dumps({'status':'BLOCKED','reason':str(e)},indent=2));return 2
if __name__=='__main__':sys.exit(main())
