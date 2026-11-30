"""Dispatch existing native Crocoddyl Box-FDDP bridge for isolated auxiliary joints only.
Never optimize feline free-root gait, contact or jump via a fixed-base solver.
"""
import argparse, hashlib, json, pathlib, subprocess, sys, tempfile, shutil
import numpy as np

def need(ok,msg):
    if not ok:raise ValueError(msg)

def checked(ref,limit=128*1024*1024):
    p=pathlib.Path(ref['file']).resolve();need(p.is_file() and p.stat().st_size<=limit,'missing/oversized input');need(hashlib.sha256(p.read_bytes()).hexdigest()==ref['sha256'],'input SHA mismatch');return p

def run(path,out):
    r=json.loads(path.read_text());need(r['schema']=='dawn-feline-crocoddyl-v1' and r['isolated_auxiliary_reviewed'] is True and r['source_motion_reviewed'] is True,'reviewed isolated auxiliary motion only')
    need(r['role'] in ('tail','ears','head_secondary') and r['mode']=='once' and r['contact_free_subsystem'] is True,'no root, limb, contact or jump optimization')
    need(not out.exists() and out.suffix=='.csv','new CSV output required')
    bridge=checked(r['bridge'],1024*1024);need(bridge.name=='crocoddyl_motion.py' and bridge.parent.name=='scripts' and bridge.parent.parent.name=='crocoddyl-motion-quality','existing Animation Quality bridge layout required')
    root=bridge.parents[2]
    # Check the actual transitive bridge sources, preserving original sibling paths.
    deps={'pinocchio-motion-quality/scripts/pinocchio_motion.py','rbdl-motion-quality/scripts/rbdl_compare.py','opensim-motion-quality/scripts/opensim_motion.py'}
    need(set(r['bridge_dependencies'])==deps,'explicit dependency hashes required')
    for rel,h in r['bridge_dependencies'].items():checked({'file':str(root/rel),'sha256':h},2*1024*1024)
    model,motion,reference,spec,worker=[checked(r[k]) for k in ('model','motion','reference','spec','worker')]
    s=json.loads(spec.read_text());need(s.get('mode')=='once' and not s.get('contacts') and s.get('no_ground_contact_confirmed') is True,'unloaded contact-free subsystem only')
    need(s.get('hero_id')==r['assetId'] and s.get('clip')==r['clip'],'clip identity mismatch')
    names=motion.open().readline().strip().split(',')[1:];aux=r['reviewed_auxiliary_joints'];need(len(aux)==len(set(aux)) and set(names)==set(aux) and set(s['crocoddyl_radii_native'])<=set(aux),'no protected joints in subsystem')
    with tempfile.TemporaryDirectory(dir=out.resolve().parent) as tmp:
        candidate=pathlib.Path(tmp)/'candidate.csv'
        p=subprocess.run([sys.executable,str(bridge),str(model),str(motion),str(reference),str(spec),str(worker),str(candidate),'--worker-sha256',r['worker']['sha256']],capture_output=True,text=True,check=True,timeout=600)
        result=json.loads(p.stdout);need(result.get('status')=='candidate_only' and result.get('backend')=='native-crocoddyl-boxfddp','real native draft required')
        need(candidate.is_file() and candidate.open().readline().strip()==motion.open().readline().strip(),'candidate CSV schema')
        a=np.loadtxt(motion,delimiter=',',skiprows=1,ndmin=2);b=np.loadtxt(candidate,delimiter=',',skiprows=1,ndmin=2);need(a.shape==b.shape and np.isfinite(b).all() and np.array_equal(a[:,0],b[:,0]),'candidate timeline')
        for k in ('bridge','model','motion','reference','spec','worker'):checked(r[k])
        for rel,h in r['bridge_dependencies'].items():checked({'file':str(root/rel),'sha256':h},2*1024*1024)
        with out.open('xb') as f, candidate.open('rb') as g:shutil.copyfileobj(g,f)
    return {'status':'candidate_only','backend':result['backend'],'candidateSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'visualApproval':False,'fullBodyContactsOptimized':False}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('recipe',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args();print(json.dumps(run(a.recipe,a.output),allow_nan=False))
