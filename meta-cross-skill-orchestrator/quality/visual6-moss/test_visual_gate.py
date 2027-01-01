import copy
from visual_gate import validate,FEATURES
def good():
 return dict(world_id='fixture_only',source_sha256='1'*64,candidate_sha256='2'*64,features={k:{'status':'VERIFIED','evidence':['unit test placeholder, not actual game'], 'source_preserved':True,'same_camera':True,'off_return':True} for k in FEATURES},native={'orientations':['landscape','portrait'],'errors':0},visual_preserved=True,performance={'budget_evidence':'fixture only'},expected_model_ids=['m1'],moss_models=[{'id':'m1','corner_scan':True,'source_geometry_evidence':'fixture','contact_and_quality_evidence':'fixture','protected_or_dry':[]}])
assert not validate(good())
for case in ['missing','partial','ios','orientation','coverage','no_evidence','no_corner']:
 d=good()
 if case=='missing':del d['features']['DoF']
 elif case=='partial':d['features']['AO']['status']='PARTIAL'
 elif case=='ios':d['claims_physical_iphone']=True
 elif case=='orientation':d['native']['orientations']=['portrait']
 elif case=='coverage':d['expected_model_ids'].append('m2')
 elif case=='no_evidence':d['features']['Moss']['evidence']=[]
 elif case=='no_corner':d['moss_models'][0]['corner_scan']=False
 assert validate(d),case
print('8 schema checks; synthetic fixtures are NOT real world evidence')
