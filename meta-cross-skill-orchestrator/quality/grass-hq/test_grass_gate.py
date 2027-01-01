from copy import deepcopy
from grass_gate import validate
proof=['fixture only']
v={'id':'meadow','status':'VERIFIED','near_representation':'cards','minimum_planes_per_near_tuft':4,'multiple_texture_or_shape_evidence':proof,'views':['close','side','top','far'],'source_preserved':True,'same_camera':True,'off_return':True}
for k in ('tilt_and_variation_evidence','root_and_ground_seam_evidence','protection_and_contact_evidence','wind_evidence','lod_visual_evidence','native_frame_evidence','interaction_evidence_or_reason'):v[k]=proof
d={'world_id':'synthetic','candidate_sha256':'1'*64,'source_sha256':'2'*64,'surface_inventory_evidence':proof,'expected_grass_region_ids':['meadow'],'status':'VERIFIED','regions':[v],'native':{'orientations':['landscape','portrait'],'errors':0},'performance':{'budget_evidence':proof},'visual_preserved':True}
assert not validate(d)
cases=[('minimum_planes_per_near_tuft',2),('minimum_planes_per_near_tuft',True),('root_and_ground_seam_evidence',[]),('views',['close','side','far']),('wind_evidence',[]),('lod_visual_evidence',[]),('source_preserved',False),('status','PARTIAL')]
for k,val in cases:
 x=deepcopy(d);x['regions'][0][k]=val;assert validate(x),(k,val)
x=deepcopy(d);x['expected_grass_region_ids'].append('unseen');assert validate(x)
x=deepcopy(d);x['regions'][0]['near_representation']='blades';assert validate(x);x['regions'][0]['volumetric_equivalence_evidence']=proof;assert not validate(x)
x=deepcopy(d);x['claims_physical_iphone']=True;assert validate(x)
x=deepcopy(d);x['status']='NOT_APPLICABLE';assert validate(x)
x['regions']=[];x['expected_grass_region_ids']=[];x['no_grass_reason_evidence']=proof;assert not validate(x)
x=deepcopy(d);x['regions'][0]['views']=[{}];assert validate(x)
x=deepcopy(d);x['native']['orientations']=[{}];assert validate(x)
x=deepcopy(d);x['expected_grass_region_ids']=[{}];assert validate(x)
print('18 receipt-shape fixtures passed; no scene/quality claim')
