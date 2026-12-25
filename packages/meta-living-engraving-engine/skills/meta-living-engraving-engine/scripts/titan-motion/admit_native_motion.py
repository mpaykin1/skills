#!/usr/bin/env python3
"""Scoped native admission gate for exact original Titan Forge target + existing donor motion.
Does not claim complete continuous collision/phone/game runtime acceptance."""
import json,sys,hashlib,struct
from pathlib import Path

def verify(model,quality):
 q=json.loads(Path(quality).read_text());b=Path(model).read_bytes();sha=hashlib.sha256(b).hexdigest();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);errors=[]
 if q.get('source_sha256')!=sha:errors.append('false or stale geometry receipt')
 if not j.get('extras',{}).get('source_donor',{}).get('no_homemade_motion'):errors.append('unverified motion origin')
 A=q.get('actual_actions',{});names=[a['name'] for a in j.get('animations',[])];
 if set(names)!=set(A):errors.append('motion list does not match actual receipt')
 for name in names:
  a=A.get(name,{})
  if a.get('native_pose_samples',0)<30 or a.get('max_new_nonadjacent_triangle_intersections')!=0 or a.get('max_severe_stretch_edges')!=0 or a.get('min_absolute_floor_m',-1)<0:errors.append(name+' geometry/contact source gate failed')
  if 'Idle' in name and (a.get('max_idle_both_knee_deg',1e9)>12 or a.get('max_idle_knee_deg',1e9)>15):errors.append(name+' standing gate failed')
 return {'status':'NATIVE_SCOPED_DONOR_PASS' if not errors else 'HOLD_TRANSFER_TO_CLAUDE','errors':errors,'target_sha256':sha,'motions':names,'actual_native_pose_samples':sum(a.get('native_pose_samples',0) for a in A.values()),'runtime_and_continuous_collision_pending':True,'author_fallback_allowed':False}
if __name__=='__main__':
 r=verify(*sys.argv[1:]);print(json.dumps(r,indent=2));sys.exit(0 if r['status']=='NATIVE_SCOPED_DONOR_PASS' else 2)
