from pathlib import Path
import json,sys
sys.path.insert(0,'qa')
from check_reference_standards import evaluate,evidence_kind,digest
R=Path('.').resolve()
C=Path('qa/standards.json');catalog=json.load(open(C));rules={r['id']:r for r in catalog['rules']}
sha=digest(Path('Drowned-City-Surface-Forge-compact.html'))
def ev(f,o):
 return {'path':f,'sha256':digest(Path(f)),'observation':o}
def row(i,status,o,**e):
 assert set(e)==set(rules[i]['required_evidence']),i
 return {'id':i,'status':status,'artifact_sha256':sha,'observation':o,'evidence':{k:ev(*v)for k,v in e.items()}}
H=('hero-on.png','Frozen actual native 3D hero, R5 exact compact.')
O=('geometry-overlay.png','Native geometry edge overlay with same camera and phase.')
P=('portrait-ref-0.png','Actual offline native portrait, no menu.')
M=('near-water-on.png','Actual closeup of wet rail, cobbles and water.')
D=('near-debug-depth.png','Actual depth receiver visualization, closest surfaces and clipped floor.')
N=('macro-rail-neutral.png','True isolated neutral light rail macro, real profile.')
C0=('proof-reference.json','Actual sampled camera vs conservative world AABB route; not full mesh dynamics.')
A=('art-review-r5-receipt.json','Actual independent frozen source and optical A/B masks with exact on restore.')
W=('water-native-proof-r5.json','Actual close/far water and frozen source toggles, rain motion phases and native taps.')
B=('pixel-proof-r5.json','HQ/compact and batch gates on matched real native frames.')
F=('frozen-art-contract-r5.json','Frozen original reference SHA, camera/time/exposure and predeclared masks.')
rows=[
 row('C01','needs-rework','Actual fixed matched pose and responsive portrait, but reference composition and edge dominance not fully matched.',**{'geometry-overlay':O,'matched-hero':H,'portrait':P}),
 row('C03','needs-rework','Actual common arclength rail curve and R4 roof, arch perspective; ideal reference perspective not yet matched.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C27','needs-rework','Actual irregular near cobbles grounded on deck, close macros and grade probes; complete shore erosion and relief remain incomplete.',macro=M,contact=C0,neutral=N),
 row('C28','needs-rework','Actual grounded planks, stones and rail sleepers; not full debris-support pairwise narrowphase.',contact=C0,macro=M),
 row('C29','needs-rework','New shared 1.44m gauge, rusted thin corroded closed sections, real sleepers and local grade raycasts; finer fracture/corrosion details remain.',macro=N,contact=C0),
 row('M15','needs-rework','Actual wet contact attenuation on low world-rest materials plus depth; no full varied historical runoff or waterline sediment gate.',macro=M,contact=C0),
 row('M16','needs-rework','Localized dark wet contact shader retained material state; rust runoff/moss/wood transition not independently complete.',macro=M,contact=C0),
 row('W01','needs-rework','Actual submerged receiver RGB and depth, distance attenuation and graded cobbles; not complete 3D terrain bathymetry and physically exact refraction.',depth=D,macro=M,contact=C0),
 row('W02','needs-rework','Native camera-dependent Fresnel and close/far transmission debug views, but no all-route continuous quantitative gate.',**{'near-far':M,'walkthrough':W}),
 row('W03','needs-rework','Actual small anisotropic stochastic waves and finite rain fronts; near/far native frames and phases, no full fluid deflection simulation.',**{'macro':M,'motion':W,'near-far':H}),
 row('W04','needs-rework','Actual independently enabled reflector, lamp and moon; frozen masks show source contributions, but exact reference reflection richness remains open.',**{'reflection-ab':A,'semantic-mask':A}),
 row('W05','needs-rework','Projected reflection broken by real depth/normal ripple, source glints and rain fronts; full material-dependent reflector blur and obstacle shadow proof unfinished.',**{'reflection-ab':A,'motion':W}),
 row('W06','needs-rework','Actual below-water terrain and wetline contact on existing props; no full water-object cross-section narrowphase.',contact=C0,depth=D,walkthrough=W),
 row('W07','needs-rework','Local wave attenuation near registered anchors; actual phase movement. Full dynamic fluid boundary and clipping negatives not demonstrated.',contact=C0,motion=W),
 row('W08','needs-rework','Real cobbles, sleeper grade and grounded timber visible through water; shore geometry and complete debris physical audit still open.',contact=C0,macro=M),
 row('W09','observed-pass','Seven independently masked frozen source/reflector A/B pairs and exact re-on; canonical source_differential reports no flags for each. Scope selected hero only.',**{'reflection-ab':A,'source-ab':A}),
 row('Q01','observed-pass','Exact reference and R4 baseline hashes, frozen pose/time/exposure and candidate SHA anchored; no artistic similarity claim.',**{'frozen-contract':F,'matched-hero':H}),
 row('Q03','needs-rework','Native close/far, neutral macro, orientation and sampled route; continuous traversal and full macro inventory pending.',**{'near-far':M,'macro':N,'walkthrough':W,'portrait':P}),
 row('Q05','needs-rework','551 conservative route samples plus grade contacts; not full mesh or all solid bodies.',contact=C0,walkthrough=W),
 row('Q07','needs-rework','Actual HQ/compact and near batch gates; full all-object mobile LOD and independent run-time GPU performance not proved.',optimization=B,**{'near-far':M}),
 row('Q08','needs-rework','Actual identical matched HQ/compact and near batch comparator; no complete separate macro comparison every LOD/animation.',optimization=B,regression=B,macro=N),
 row('Q09','observed-pass','Real offline native landscape/portrait and actual time-distinct motion, no physical iPhone claim.',**{'native-proof':C0,'motion':W,'portrait':P})
]
for r in rows:
 for kind,item in r['evidence'].items():evidence_kind(R,item,kind)
m={'schema':1,'standard_catalog_sha256':digest(C),'scene_id':'A02-REF-ARCH-R5','reviewer':'Dot scoped native evidence evaluator; not owner aesthetic reviewer','owner_scope':'Owner requested all 85 criteria before screenshots. Only scoped actual R5 review. Tower/Abyss protected; no modification.', 'artifact':ev('Drowned-City-Surface-Forge-compact.html','Exact native R5 compact.'),'frozen_reference_contract':ev(*F),'owner_art_v2_manifest':ev('owner-art-v2-manifest-private.json','V2 native manifest; private source stays local.'),'feature_inventory':{k:{'state':'present','reason':'Existing R4 preserved feature; inventory not rule acceptance','evidence':ev(*C0)}for k in catalog['features']},'protected_versions':{},'rule_reviews':rows}
res=evaluate(m,R,v2_script=R/'qa/art_acceptance.py')
json.dump(m,open('owner-standard-review-r5-private.json','w'),indent=2)
pub={'status':'BLOCKED_EVIDENCE','reason':res.get('reason'),'catalog_sha256':m['standard_catalog_sha256'],'artifact_sha256':sha,'applicable':len(rules),'reviewed':len(rows),'reviewed_observed_pass':sum(r['status']=='observed-pass'for r in rows),'reviewed_needs_rework':sum(r['status']=='needs-rework'for r in rows),'unreviewed_ids':sorted(set(rules)-{r['id']for r in rows}),'reviews':[{'id':r['id'],'status':r['status'],'observation':r['observation'],'evidence_sha256':{k:v['sha256']for k,v in r['evidence'].items()}}for r in rows],'scope':'Partial actual evidence only; all 85 required. Protected files not rehydrated locally in this worktree; untouched R4/source branch. No owner-facing screenshots before full verified criteria.'}
json.dump(pub,open('owner-standard-summary-r5.json','w'),indent=2)
print(json.dumps({k:v for k,v in pub.items()if k!='reviews'},indent=2))
