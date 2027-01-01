"""Fail-closed evidence receipt shape for Grass HQ; not renderer/art verification."""
import json,re,sys
def evidence(v):
 return isinstance(v,list) and len(v)>0 and all(isinstance(s,str) and s.strip() for s in v)
def exact_strings(v,choices):
 return isinstance(v,list) and all(isinstance(s,str) for s in v) and len(v)==len(choices) and set(v)==choices
def validate(d):
 e=[]
 if not isinstance(d,dict):return ['receipt_not_object']
 for k in ('source_sha256','candidate_sha256'):
  if not isinstance(d.get(k),str) or not re.fullmatch('[0-9a-f]{64}',d[k]):e.append(k)
 if not isinstance(d.get('world_id'),str) or not d['world_id'].strip():e.append('world_id')
 if not evidence(d.get('surface_inventory_evidence')):e.append('actual_surface_inventory_missing')
 regions=d.get('regions')
 expected=d.get('expected_grass_region_ids')
 if not isinstance(expected,list) or not all(isinstance(x,str) and x.strip() for x in expected) or len(set(expected))!=len(expected):e.append('expected_region_ids_invalid')
 if d.get('status')=='NOT_APPLICABLE':
  if expected!=[] or regions!=[] or not evidence(d.get('no_grass_reason_evidence')):e.append('unproved_no_grass_world')
  return e
 if d.get('status')!='VERIFIED':e.append('grass_status_not_verified')
 if not isinstance(regions,list) or not regions:return e+['missing_regions']
 ids=[]
 for v in regions:
  if not isinstance(v,dict):e.append('invalid_region');continue
  k=str(v.get('id',''))
  if not k.strip():e.append('region_id')
  ids.append(k)
  if v.get('status')!='VERIFIED':e.append(k+':status')
  rep=v.get('near_representation')
  if rep=='cards':
   cards=v.get('minimum_planes_per_near_tuft')
   if type(cards) is not int or cards<3:e.append(k+':near_planes_below_three')
   if not evidence(v.get('multiple_texture_or_shape_evidence')):e.append(k+':card_variation_missing')
  elif rep in ('blades','hybrid'):
   if not evidence(v.get('volumetric_equivalence_evidence')):e.append(k+':volumetric_equivalence_missing')
  else:e.append(k+':representation_missing')
  for key in ('tilt_and_variation_evidence','root_and_ground_seam_evidence','protection_and_contact_evidence','wind_evidence','lod_visual_evidence','native_frame_evidence','interaction_evidence_or_reason'):
   if not evidence(v.get(key)):e.append(k+':'+key)
  if not exact_strings(v.get('views'),{'close','side','top','far'}):e.append(k+':required_views_missing')
  if v.get('source_preserved') is not True or v.get('same_camera') is not True or v.get('off_return') is not True:e.append(k+':nonregression_missing')
 if len(ids)!=len(set(ids)) or not exact_strings(expected,set(ids)):e.append('region_inventory_incomplete')
 native=d.get('native',{})
 if not isinstance(native,dict) or not exact_strings(native.get('orientations'),{'landscape','portrait'}) or type(native.get('errors')) is not int or native['errors']!=0:e.append('native_LP_zero_errors_missing')
 perf=d.get('performance',{})
 if not isinstance(perf,dict) or not evidence(perf.get('budget_evidence')):e.append('performance_budget_missing')
 if d.get('visual_preserved') is not True:e.append('visual_acceptance_missing')
 if d.get('claims_physical_iphone') is True and not evidence(d.get('physical_iphone_evidence')):e.append('unverified_phone_claim')
 return e
if __name__=='__main__':
 if len(sys.argv)!=2:raise SystemExit('usage: grass_gate.py receipt.json')
 e=validate(json.load(open(sys.argv[1],encoding='utf-8')));print(json.dumps({'status':'PASS_RECEIPT_SHAPE_ONLY' if not e else 'HOLD','errors':e}));raise SystemExit(bool(e))
