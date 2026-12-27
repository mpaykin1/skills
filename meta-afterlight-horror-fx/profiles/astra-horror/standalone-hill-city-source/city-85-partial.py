import json,sys
from pathlib import Path
sys.path.insert(0,'qa')
from check_reference_standards import evidence_kind,digest,evaluate
R=Path('.').resolve();C=Path('qa/standards.json');catalog=json.load(open(C));rules={r['id']:r for r in catalog['rules']};sha=digest(Path('Drowned-City-Surface-Forge-compact.html'))
def ev(f,o):return {'path':f,'sha256':digest(Path(f)),'observation':o}
def row(i,status,o,**e):
 assert set(e)==set(rules[i]['required_evidence']),i
 return {'id':i,'status':status,'artifact_sha256':sha,'observation':o,'evidence':{k:ev(*v)for k,v in e.items()}}
H=('compact-hero-on.png','Actual frozen final integrated native scene; exact source SHA.')
O=('compact-geometry-overlay.png','Actual integrated geometry overlay, camera fixed.')
D=('compact-geometry-depth.png','Actual native depth render of 3D city and foreground.')
N=('compact-geometry-neutral.png','Actual native neutral visible geometry; no concept art.')
S=('compact-geometry-silhouette.png','Actual native silhouette; real city roofline.')
M=('compact-macro-house-neutral.png','Actual touched house in neutral light, isolated.')
U=('compact-macro-cupola-neutral.png','Actual touched dome in neutral light, isolated.')
NF=('compact-near.png','Actual native near route debug viewpoint; not proof of walking through all city.')
W=('city-native-proof.json','Actual integrated hero and near native renders, source pairs, actual touch/orbit/return.')
P=('portrait-ref-0.png','Actual final mobile portrait offline native scene.')
R0=('proof-reference.json','Actual final compact and portrait route and taps, sampled contact; not full city mesh collision.')
F=('frozen-r5-preserved-contract.json','Inherited exact frozen R5 original reference camera/time/exposure and masks; no post hoc edits.')
A=('city-final-receipt.json','Actual final frozen source/reflector pairs and HQ/compact comparisons; scope not full V2.')
rows=[
 row('C03','needs-rework','Real coherent perspective and a tiered skyline; reference exact composition remains unresolved.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C04','observed-pass','Actual native depth and overlay show separate foreground, middle arcade/rail and tiers with occlusion and staggered gaps; only structural depth scope.',**{'depth':D,'geometry-overlay':O}),
 row('C07','needs-rework','Native neutral and silhouette verify masses, separate roof types and actual windows. Some macro forms still simpler than reference.',neutral=N,silhouette=S),
 row('C09','needs-rework','Actual new city waterfront arches have open interiors and masonry supports; full ornamental arch close QA and joint fracture still incomplete.',neutral=N,macro=M),
 row('C16','needs-rework','33 separate houses, cupola, bell towers, stepped masonry gables, four terrain tiers, real dormers/window frames; native city depth and macros. Close sculptural details still too limited versus reference.',silhouette=S,depth=D,macro=U),
 row('C17','needs-rework','Real 4-tier terrain and city arcades, actual lane segments and distinct houses. Full playable city street connections and world path unobstructed not tested.',neutral=N,depth=D,walkthrough=W),
 row('C18','needs-rework','Actual differently sized recessed panes, timber mullions, shutters, deep apertures, sparse warm windows; no full curtains or furnished room interior audit.',macro=M,**{'local-light':A}),
 row('C19','needs-rework','Actual near/far, material grouping and Atlas comparison; no distance-specific authored LOD tiers for every new house.',**{'near-far':NF,'optimization':A}),
 row('C20','needs-rework','Source varied independent quoins, edge patches, roof forms and metric UV; full damaged architecture/repair narrative incomplete.',neutral=N,macro=M),
 row('M02','needs-rework','Native macro shows metric material continuity rather than repeated identical dark stamps. Full three-scale independent physical material maps still not verified.',macro=M,**{'near-far':NF}),
 row('M03','needs-rework','Native neutral and macro demonstrate multiple stone/plaster families with dark trim. Full material palette and optical accuracy below reference.',neutral=N,macro=M),
 row('M08','needs-rework','Same deterministic source and real native touch+orbit/return, continuous metric facade UV; no exhaustive per-object procedural micro-detail/mutation audit.',**{'near-far':NF,'inspect':W,'regression':A}),
 row('L01','observed-pass','Same exact prior fixed hero pose and masks, time and exposure retained; actual new artifact recorded.',**{'frozen-contract':F,'matched-hero':H}),
 row('W09','observed-pass','All seven canonical frozen source/reflector pairs, independent masks, exact re-on in selected hero. Scoped actual A/B only.',**{'reflection-ab':A,'source-ab':A}),
 row('Q01','observed-pass','Exact private reference SHA, prior actual R5 hero SHA, final candidate SHA, actual frozen capture. Diagnostics are not an art score.',**{'frozen-contract':F,'matched-hero':H}),
 row('Q03','needs-rework','Actual near/far, neutral close, animation and portrait, but full continuous city walkthrough remains absent.',**{'near-far':NF,'macro':M,'walkthrough':W,'portrait':P}),
 row('Q04','needs-rework','Real house and dome touch six angles+return, three preserved props in both orientations. All 33 individual house taps and every detail not checked.',inspect=W,regression=A),
 row('Q05','needs-rework','Actual sampled route plus source footprint and 35 foundation ray audits. Not complete continuous full-world narrowphase, tree/rail contact all parts.',contact=R0,walkthrough=W),
 row('Q07','needs-rework','Actual HQ/compact and batch image comparator, no exhaustive LOD or physical device performance.',optimization=A,**{'near-far':NF}),
 row('Q08','needs-rework','Actual matched render comparison but not full individual material and animation LOD inventory.',optimization=A,regression=A,macro=M),
 row('Q09','observed-pass','Actual offline compact/portrait native frame changes, selection and no unexpected requests/errors. Physical iPhone not tested.',**{'native-proof':R0,'motion':R0,'portrait':P})
]
for r in rows:
 for k,z in r['evidence'].items():evidence_kind(R,z,k)
m={'schema':1,'standard_catalog_sha256':digest(C),'scene_id':'A02-STD02-CITY-SOURCE-FINAL','reviewer':'Dot scoped native source evidence reviewer, not artistic owner approval','owner_scope':'Owner wants all 85 criteria before screenshot; exact R5 baseline preserved, partial source-only review','artifact':ev('Drowned-City-Surface-Forge-compact.html','Exact final integrated candidate'),'frozen_reference_contract':ev(*F),'feature_inventory':{k:{'state':'present','reason':'Existing R5 feature present; scope only city source; no feature acceptance','evidence':ev(*R0)}for k in catalog['features']},'protected_versions':{},'rule_reviews':rows}
res=evaluate(m,R,v2_script=R/'qa/art_acceptance.py')
pub={'status':res['status'],'reason':res.get('reason'),'full_v2':'BLOCKED_EVIDENCE: complete current nine-material close/rotating-light gate not supplied','artifact_sha256':sha,'catalog_sha256':m['standard_catalog_sha256'],'applicable':len(rules),'reviewed':len(rows),'observed_pass':sum(r['status']=='observed-pass'for r in rows),'needs_rework':sum(r['status']=='needs-rework'for r in rows),'unreviewed_ids':sorted(set(rules)-{r['id']for r in rows}),'reviews':[{'id':r['id'],'status':r['status'],'observation':r['observation'],'evidence_sha256':{k:v['sha256']for k,v in r['evidence'].items()}}for r in rows],'scope':'Actual partial current artifact evidence only. Protected versions unchanged upstream; exact files not rehydrated locally. No full child STD02/GEO03 completion or owner-accepted art.'}
json.dump(pub,open('city-85-partial-receipt.json','w'),indent=2)
print(json.dumps({k:v for k,v in pub.items()if k!='reviews'},indent=2))
