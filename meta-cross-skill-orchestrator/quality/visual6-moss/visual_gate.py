"""Fail-closed receipt shape validation, NOT renderer execution or a proof of truth."""
import json,re,sys
FEATURES=('PBR','AO','SkyLight','Bloom','VolumetricFog','DoF','Moss')
STATUS={'VERIFIED','PARTIAL','HOLD','NOT_IMPLEMENTED'}
def issue(msg,errors):errors.append(msg)
def validate(d):
 err=[]
 if not isinstance(d,dict):return ["receipt_not_object"]
 if not isinstance(d.get('world_id'),str) or not d['world_id'].strip():issue('world_id',err)
 for k in ['source_sha256','candidate_sha256']:
  if not isinstance(d.get(k),str) or not re.fullmatch('[0-9a-f]{64}',d[k]):issue(k,err)
 a=d.get('features')
 if not isinstance(a,dict):return err+['features_missing']
 if set(a)!=set(FEATURES):issue('exact_seven_feature_keys_required',err)
 for k in FEATURES:
  v=a.get(k)
  if not isinstance(v,dict):issue(k+':missing',err);continue
  if v.get('status') not in STATUS:issue(k+':status',err);continue
  if v['status']!='VERIFIED':issue(k+':'+v['status'],err);continue
  evidence=v.get('evidence')
  if not isinstance(evidence,list) or not evidence or not all(isinstance(r,str) and r.strip() for r in evidence):issue(k+':actual_evidence_missing',err)
  if v.get('source_preserved') is not True or v.get('same_camera') is not True or v.get('off_return') is not True:issue(k+':nonregression_proof_missing',err)
 native=d.get('native')
 if not isinstance(native,dict) or set(native.get('orientations',[]))!={'landscape','portrait'} or not isinstance(native.get('errors'),int) or native.get('errors')!=0:issue('native_LP_zero_errors_missing',err)
 if d.get('visual_preserved') is not True:issue('visual_acceptance_missing',err)
 if not isinstance(d.get('performance'),dict) or not d['performance'].get('budget_evidence'):issue('performance_budget_missing',err)
 if d.get('claims_physical_iphone') is True and not d.get('physical_iphone_evidence'):issue('physical_iphone_claim_without_test',err)
 moss=d.get('moss_models')
 if not isinstance(moss,list) or not moss:issue('all_model_moss_inventory_missing',err)
 else:
  ids=[]
  for v in moss:
   if not isinstance(v,dict):issue('invalid_moss_model',err);continue
   ids.append(v.get('id'))
   if not isinstance(v.get('id'),str) or not v['id'].strip():issue('moss_model_id',err)
   if v.get('corner_scan') is not True or not v.get('source_geometry_evidence'):issue(str(v.get('id'))+':actual_corner_scan_missing',err)
   if not isinstance(v.get('protected_or_dry'),list):issue(str(v.get('id'))+':protective_surface_review_missing',err)
   if not v.get('contact_and_quality_evidence'):issue(str(v.get('id'))+':contact_quality_missing',err)
  if len(set(ids))!=len(ids):issue('duplicate_moss_model',err)
  w=d.get('expected_model_ids')
  if not isinstance(w,list) or not all(isinstance(i,str) and i.strip() for i in w) or set(w)!=set(ids):issue('model_inventory_incomplete',err)
 return err
def main():
 if len(sys.argv)!=2:raise SystemExit('usage: visual_gate.py receipt.json')
 e=validate(json.load(open(sys.argv[1],encoding='utf-8')));print(json.dumps({'status':'PASS_RECEIPT_SHAPE_ONLY' if not e else 'HOLD','errors':e,'scope':'receipt schema, not independently verified art/rendering'},ensure_ascii=False));raise SystemExit(bool(e))
if __name__=='__main__':main()
