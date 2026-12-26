"""Fail-closed evidence gate; host must supply actual measurements, not a renderer."""
import json,re,sys,math
HEX=re.compile(r'^[0-9a-f]{64}$')
def evaluate(r):
    errors=[]
    if not HEX.fullmatch(str(r.get('master_sha256',''))):errors.append('master hash missing')
    if not HEX.fullmatch(str(r.get('candidate_sha256',''))):errors.append('candidate hash missing')
    if r.get('provenance')!='CLEARED':errors.append('source provenance not cleared')
    if r.get('scope')!='full_model_game_ready':errors.append('not full model evidence')
    for k in ('geometry_pass','uv_pass','all_source_pbr_pass','collision_pass','original_motion_pass','loader_pass','world_pass','all_six_inspection_pass','actual_runtime_pass','readback_exact'):
        if r.get(k) is not True:errors.append(k)
    if r.get('primitive_fallback') is not False:errors.append('primitive fallback/unknown')
    try:
        old,new=r['master_total_bytes'],r['candidate_total_bytes']
        if not isinstance(old,int) or not isinstance(new,int) or new<=0 or new>=old:errors.append('no total byte benefit')
        if not math.isfinite(r['surface_distance_relative']) or not (0<=r['surface_distance_relative']<=.001):errors.append('surface distance')
        rows=r['views']; sides={x['side'] for x in rows}
        if sides!={'front','back','left','right','top','bottom'}:errors.append('missing sides')
        for x in rows:
            if not (math.isfinite(x['iou']) and .995<=x['iou']<=1 and math.isfinite(x['ssim']) and .99<=x['ssim']<=1):errors.append('view metric: '+x['side'])
        if r.get('source_has_motion') and r.get('all_source_poses_pass') is not True:errors.append('source pose gate')
    except (KeyError,TypeError,ValueError,AttributeError):errors.append('missing/invalid numerical evidence')
    return {'decision':'QUALIFIED_CANDIDATE' if not errors else 'HOLD_KEEP_MASTER','errors':errors,'note':'Host acceptance requires actual proof; no metric is inferred.'}
if __name__=='__main__':
 r=evaluate(json.load(open(sys.argv[1])));print(json.dumps(r,indent=2));raise SystemExit(bool(r['errors']))
