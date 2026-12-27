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
H=('hero-on.png','Frozen actual native 3D hero, R7 exact compact.')
O=('geometry-overlay.png','Native geometry edge overlay with same camera and phase.')
P=('portrait-hero.png','Actual offline native portrait, no menu.')
M=('near-water-on.png','Actual closeup of wet rail, cobbles and water.')
D=('near-debug-depth.png','Actual depth receiver visualization, closest surfaces and clipped floor.')
N=('macro-rail-neutral.png','True isolated neutral light rail macro, real profile.')
C0=('orbit-native-r7.json','Actual sampled camera vs conservative world AABB route; not full mesh dynamics.')
A=('art-review-r7-receipt.json','Actual independent frozen source and optical A/B masks with exact on restore.')
W=('water-native-proof-r7.json','Actual close/far water and frozen source toggles, rain motion phases and native taps.')
B=('pixel-proof-r7.json','HQ/compact and batch gates on matched real native frames.')
F=('frozen-art-contract-r7.json','Frozen original reference SHA, camera/time/exposure and predeclared masks.')
T=('compact-tram-macro.png','Actual isolated source-metric tram macro under matched neutral light.')
K=('compact-kiosk-macro.png','Actual isolated kiosk with ribs, thin frames, glass and interior.')
I=('inspect-native-montage.jpg','Actual roots/component native six-side views in both orientations; underlying orbit proof records state.')
L=('hero-kiosk-off.png','Native local donor lamp off at frozen camera and time.')
S=('compact-tram-side-2.png','Native rear neutral view; real tram doors and frames.')
CL=('compact-clock-macro.png','Native exact #371 clock source, seated against actual terrain; neutral macro.')
CI=('compact-city-macro.png','Native isolated true city house 199, actual geometry and metric UV.')
SI=('geometry-silhouette.png','Actual solid geometry silhouette, all native city tiers.')
ND=('geometry-neutral.png','Actual solid neutral geometry, including true city supports and openings.')
DD=('geometry-depth.png','Actual native solid depth buffer view.')
rows=[
 row('C16','needs-rework','Exact #372 four actual tiers, 33 houses plus dome/towers; source silhouette and native close view, edge density and full artistic equivalence open.',silhouette=SI,depth=DD,macro=CI),
 row('C17','needs-rework','Actual deep city arcade and terrain supports, native depth and walkthrough; not complete all-city art acceptance.',neutral=ND,depth=DD,walkthrough=W),
 row('C18','needs-rework','Actual recessed distinct windows, shutters, warm rooms and frames, independent city geometry; full near detail and lighting unapproved.',macro=CI,**{'local-light':H}),
 row('C19','needs-rework','Actual tiered city source and selective batch pixel comparison; full true LOD transitions and mobile device performance not established.',**{'near-far':M,'optimization':B}),
 row('C22','needs-rework','Exact #371 seven closed cast sections, true bevels, 18 lugs, 8 scrolls, rear, independent glass and authentic dial. Native macro and orbit; reference texture richness still below target.',macro=CL,inspect=I),
 row('C23','needs-rework','Exact #371 12 numerals,60 ticks,2 hands,7 shards,13 cracks and true enamel aperture. Actual terrain support verified by projected triangle clipping and module support query; complete rubble contact/visual parity pending.',macro=CL,contact=C0),
 row('L02','needs-rework','Actual source differential rerun and physically motivated local warmed lamp at flame center, with no global flood; reference booth warmth still unapproved.',**{'local-light':L,'source-ab':A}),

 row('C21','needs-rework','Actual source-derived tram and kiosk functional detail, interior and visible hardware; other object classes remain unreviewed.',neutral=S,inspect=I),
 row('C24','needs-rework','Exact #370 integrated source donor shell, 72 closed deformed panels, frames, real openings and fittings. Native in-city macro and orbit; artistic richness unapproved.',neutral=S,macro=T,inspect=I),
 row('C25','needs-rework','Actual 13 source mesh hashes, source pose, 30 opening rays and 4 broken-window rays; source contacts submerged in R5, full support narrowphase unfinished.',contact=C0,inspect=I,macro=T),
 row('C26','needs-rework','Exact #367 integrated kiosk geometry, ribbed roof, fine frames, interior and real emitter anchor; full local-contact audit and parity open.',macro=K,inspect=I,**{'local-light':L}),
 row('M08','needs-rework','Actual sourceMetres tram and kiosk UV sampled on native orbit/return; not all model classes covered.',**{'near-far':M,'inspect':I,'regression':B}),
 row('M12','needs-rework','Tram real repair panels, seams, fasteners and source-metric layered ageing; not all metal history and labels validated against reference.',macro=T,inspect=I),
 
 row('Q04','needs-rework','Actual source roots and selected components in both orientations; full every-object audit and physical iPhone remain open.',inspect=I,regression=B),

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
 row('W09','observed-pass','Seven independently masked frozen source/reflector A/B pairs rerun; all seven exact on restoration and no source spill flags. Scope selected hero only.',**{'reflection-ab':A,'source-ab':A}),
 row('Q01','observed-pass','Exact reference and R4 baseline hashes, frozen pose/time/exposure and candidate SHA anchored; no artistic similarity claim.',**{'frozen-contract':F,'matched-hero':H}),
 row('Q03','needs-rework','Native close/far, neutral macro, orientation and sampled route; continuous traversal and full macro inventory pending.',**{'near-far':M,'macro':N,'walkthrough':W,'portrait':P}),
 row('Q05','needs-rework','551 conservative route samples plus grade contacts; not full mesh or all solid bodies.',contact=C0,walkthrough=W),
 row('Q07','needs-rework','Actual HQ/compact and near batch gates; full all-object mobile LOD and independent run-time GPU performance not proved.',optimization=B,**{'near-far':M}),
 row('Q08','needs-rework','Actual identical matched HQ/compact and near batch comparator; no complete separate macro comparison every LOD/animation.',optimization=B,regression=B,macro=N),
 row('Q09','observed-pass','Real offline native landscape/portrait and actual time-distinct motion, no physical iPhone claim.',**{'native-proof':C0,'motion':W,'portrait':P})
]
for r in rows:
 for kind,item in r['evidence'].items():evidence_kind(R,item,kind)
m={'schema':1,'standard_catalog_sha256':digest(C),'scene_id':'A02-REF-ARCH-R7','reviewer':'Dot scoped native evidence evaluator; not owner aesthetic reviewer','owner_scope':'Owner requested all 85 criteria before screenshots. Only scoped actual R7 review. Tower/Abyss protected; no modification.', 'artifact':ev('Drowned-City-Surface-Forge-compact.html','Exact native R7 compact.'),'frozen_reference_contract':ev(*F),'owner_art_v2_manifest':ev('owner-art-v2-manifest-private.json','V2 native manifest; private source stays local.'),'feature_inventory':{k:{'state':'present','reason':'Existing R6 preserved feature; inventory not rule acceptance','evidence':ev(*C0)}for k in catalog['features']},'protected_versions':{n:ev(f,'Exact read-only protected baseline, never modified')for n,f in {'A03-Abyss':'baseline/approved-baseline-A03-pressure.html','A01-Tower-R1':'baseline/Storm-Tower-R1.html','A01-Tower-R1-HQ':'baseline/Storm-Tower-R1-HQ.html','A01-Tower-R2':'baseline/Storm-Tower-R2.html','A01-Tower-R2-HQ':'baseline/Storm-Tower-R2-HQ.html'}.items()},'rule_reviews':rows}
res=evaluate(m,R,v2_script=R/'qa/art_acceptance.py')
json.dump(m,open('owner-standard-review-r7-private.json','w'),indent=2)
pub={'status':'BLOCKED_EVIDENCE','reason':res.get('reason'),'catalog_sha256':m['standard_catalog_sha256'],'artifact_sha256':sha,'applicable':len(rules),'reviewed':len(rows),'reviewed_observed_pass':sum(r['status']=='observed-pass'for r in rows),'reviewed_needs_rework':sum(r['status']=='needs-rework'for r in rows),'unreviewed_ids':sorted(set(rules)-{r['id']for r in rows}),'reviews':[{'id':r['id'],'status':r['status'],'observation':r['observation'],'evidence_sha256':{k:v['sha256']for k,v in r['evidence'].items()}}for r in rows],'scope':'Partial actual evidence only; all 85 required. All five protected baseline hashes checked read-only; untouched R6/source branch. No owner-facing screenshots before full verified criteria.'}
json.dump(pub,open('owner-standard-summary-r7.json','w'),indent=2)
print(json.dumps({k:v for k,v in pub.items()if k!='reviews'},indent=2))
