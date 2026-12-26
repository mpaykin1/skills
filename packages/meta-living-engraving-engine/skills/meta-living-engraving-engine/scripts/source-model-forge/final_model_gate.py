"""Fail-closed semantic final-model admission, not a replacement for mesh render/collision tests."""
import argparse,json,re,pathlib
HEX=re.compile(r'^[0-9a-f]{64}$')
KINDS={'house','titan','hero','tree','vine','lantern','mechanism','rock','terrain','road','prop','effect'}
PRIMITIVES={'box','sphere','cylinder','cone','plane','torus','capsule','icosahedron','primitive_proxy','fallback_cube'}
def validate(m):
    errors=[]
    if m.get('role') in {'invisible_collider','mask','light_volume','functional_child'}:
        # A visible final model can never exempt itself by having an unnamed technical role.
        if m.get('role')=='functional_child' and m.get('parent_verified') is True:return []
        if m.get('role')!='functional_child' and m.get('visible') is False:return []
        return ['technical primitive exemption requires actual parent or invisible tag']
    if m.get('kind') not in KINDS:errors.append('unknown final category')
    if not HEX.fullmatch(str(m.get('source_sha256',''))):errors.append('missing exact source hash')
    if m.get('provenance')!='CLEARED':errors.append('source rights not verified')
    if m.get('construction') in PRIMITIVES or m.get('fallback_primitive') is True:errors.append('primitive or fallback final model')
    if not m.get('native_geometry') or not m.get('triangles',0)>0:errors.append('actual mesh evidence missing')
    if not m.get('source_route') in {'derived_master','approved_existing','source_procedural'}:errors.append('no model source route')
    # A sculpted continuous mesh can be a single semantic shell; require actual reference gate.
    parts=m.get('semantic_parts',[])
    if len(set(parts))<2 and m.get('sculpted_silhouette_verified') is not True:errors.append('no structural complexity evidence')
    if m.get('visual_checks',0)<3:errors.append('fewer than 3 actual model views')
    if not m.get('atlas_readback'):errors.append('missing post-Atlas readback')
    return errors
def audit(items):
    result=[{'id':m.get('id'),'errors':validate(m)} for m in items]
    return {'pass':bool(items) and all(not r['errors'] for r in result),'checked':len(result),'results':result}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('input',type=pathlib.Path);a=p.parse_args()
    r=audit(json.loads(a.input.read_text()));print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(not r['pass'])
