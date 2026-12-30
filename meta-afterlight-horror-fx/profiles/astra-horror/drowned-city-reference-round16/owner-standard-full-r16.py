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
H=('hero-on.png','Frozen actual native 3D hero, R16 exact compact.')
O=('geometry-overlay.png','Native geometry edge overlay with same camera and phase.')
P=('portrait-hero.png','Actual offline native portrait, no menu.')
M=('near-water-on.png','Actual closeup of wet rail, cobbles and water.')
D=('near-debug-depth.png','Actual depth receiver visualization, closest surfaces and clipped floor.')
N=('macro-rail-neutral.png','True isolated neutral light rail macro, real profile.')
C0=('orbit-native-r16.json','Actual sampled camera vs conservative world AABB route; not full mesh dynamics.')
A=('art-review-r16-receipt.json','Actual independent frozen source and optical A/B masks with exact on restore.')
W=('water-native-proof-r16.json','Actual close/far water and frozen source toggles, rain motion phases and native taps.')
B=('pixel-proof-r16.json','HQ/compact and batch gates on matched real native frames.')
F=('frozen-art-contract-r16.json','Frozen original reference SHA, camera/time/exposure and predeclared masks.')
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

LG=('legacy-limestone-neutral.png','Actual isolated source stone macro, immutable metric coordinates.')
PL=('legacy-lime-shell-neutral.png','Actual isolated existing thin physical lime shell with full material map.')
RF=('legacy-roof-iron-neutral.png','Actual source truss iron detail, neutral native light.')
GL=('legacy-roof-glass-neutral.png','Actual isolated transparent glazing with source dirt/opacity.')
RW=('legacy-rail-wood-neutral.png','Actual original rail sleeper, metric fibres and source wetness.')
RC=('legacy-rail-crown-neutral.png','Actual rail crown neutral macro with physical known roughness.')
FA=('legacy-rail-fastener-neutral.png','Actual original rail fastening chair/plate macro.')
IL=('extra-ivy-neutral.png','Actual original branched 3D ivy mesh, native isolate.')
CC=('extra-canopy-neutral.png','Actual cast iron canopy column neutral close view.')
IK=('extra-kiosk-neutral.png','Actual physical light source isolated from kiosk.')
LR=('legacy-native-r16.json','Actual nine source role macro rotating directional light/independent micro wet toggles and exact return.')
EX=('extra-native-r16.json','Actual world-source ivy phase and rotating light on real clock/tram/canopy/lamp.')
MI=('material-inventory-r16.json','Native actual visible material inventory with texture dimensions/channel presence.')
RA=('legacy-direct-map-proof.json','Direct exact source generator maps and hashes; native legacy receipt measures actual UV/rest phase bins.')
SA=('source-negative-audit-r16.json','Actual source/geometry/motion audit: explicit currently missing physics/lighting mechanisms; not a positive physical-contact proof.')
TH=('derived-hero-thumbnail.png','Derived thumbnail from frozen actual native hero, no synthesized geometry.')
GS=('derived-hero-grayscale.png','Derived grayscale from frozen actual native hero, no exposure change.')
DM=('derived-hero-detail-map.png','Actual hero luminance local-gradient density diagnostic, not artistic score.')
OS=('owner-scope-r16.json','Current exact artifact and protected SHA inventory, explicit no owner acceptance.')
waterp=json.load(open('water-debug-metric-r16.json'));ar=json.load(open('art-review-r16-receipt.json'));bounce=ar.get('wetBounce');wb=bool(bounce and not bounce.get('flags') and bounce.get('reon_exact') and bounce.get('geometry',{}).get('status','').startswith('actual clear'))
near=waterp['views']['near'];far=waterp['views']['hero'];close=waterp['views']['close'];npair=waterp['nearPairs']
w02=far['fresnelEncodedMean']>near['fresnelEncodedMean']+.035 and far['fresnelEncodedMean']>close['fresnelEncodedMean']+.035 and all(npair[k]['changed'] and npair[k]['restored'] for k in ('reflection','transmission'))
w01=near['depthEncodedP10P90'][1]-near['depthEncodedP10P90'][0]>.015 and near['validRefractionRatio']>.08 and npair['transmission']['changed'] and npair['transmission']['restored']
WD=('water-debug-metric-r16.json','Actual current native depth, Fresnel, refraction, near/close masks and fresh settled receiver metrics.')
weather=json.load(open('weather-fog-diagnostics-r16.json'));af=weather['fog']['technicalDensityPass'];arain=weather['rain']['technicalLightPass'];ac=weather['rain']['technicalContactPass']
WF=('weather-fog-diagnostics-r16.json','Actual R16 native world-position metric fog, independent source A/B and uniform negative; rain static-source triangle contacts and negative bypass, local light interaction.')
MS=('unbatched-masonry-stone-laminated-spall-0-lit.png','Actual selected closed recessed mineral cap rendered by the frozen native source, scope only.');ML=('unbatched-masonry-lime-through-flake-0-lit.png','Actual physical 26 supported shell tears, original mineral base visible, scope only.');MA=('unbatched-masonry-arch-cap-spall-0-lit.png','Actual physical 48 arch cap pockets, original structural profile preserved.');MN=('unbatched-masonry-lime-through-flake-0-neutral.png','Actual shell thickness and through-layer opening at neutral light.')
rows=[
 row('C02','needs-rework','Actual clock bbox deviation .035683→.007534, crop67→0 pixels and frozen hero overlay; full reference composition still unaccepted.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C04','needs-rework','Actual metric depth and geometry overlay with three-dimensional occlusions; distant and near separation not yet artistically comparable to reference.',depth=DD,**{'geometry-overlay':O}),
 row('C05','needs-rework','Actual fixed clock/booth isolated source silhouette overlap reduced19361→16545; visible booth14475→17012 pixels. Full reference negative-space rhythm unaccepted.',silhouette=SI,**{'matched-hero':H}),
 row('C06','needs-rework','Actual reduced and grayscale frame hierarchy; foreground clock and canopy contrast still differ from reference.',thumbnail=TH,grayscale=GS),
 row('C07','needs-rework','Actual neutral geometry and solid silhouette reveal physical shapes; full art audit every model class not complete.',neutral=ND,silhouette=SI),
 row('C08','needs-rework','Actual key-route motion and hero; only sampled narrow corridor not all camera ranges and all back walls.',walkthrough=('key-route-r16-proof.json','Actual keyboard movement and physical route samples.'),**{'matched-hero':H}),
 row('C09','needs-rework','Actual #395 103 directional stone spalls + 26 supported physical lime tears; full reference irregularity and material depth incomplete.',neutral=ND,macro=MS),
 row('C10','needs-rework','Actual #395 48 enclosed arch cap pockets preserving source radial profile, 70 open rays and 10 solid controls; all seam profiles not reference matched.',macro=MA,**{'geometry-overlay':O}),
 row('C11','needs-rework','Actual main and secondary truss geometry, roof neutral and source iron macro; full art and structural detail still incomplete.',neutral=ND,macro=RF),
 row('C12','needs-rework','Actual canopy and source metal hardware, native close and orbit; all welding/connection history not validated.',macro=RF,inspect=EX),
 row('C13','needs-rework','Original real source thickness retained for stone/iron/glass and source isolated macro; every bevel and all object classes not audited.',macro=GL,inspect=LR),
 row('C14','needs-rework','Actual roof glass opacity map and original missing roof panels; retained source geometry and clock/tram broken glass; full independent physical deformation/shape audit pending.',macro=GL,inspect=LR),
 row('C15','needs-rework','Actual selected two-pier directional recesses, original closed cap volume; full capital detail unchanged and not reference accepted.',macro=CC,neutral=ND),
 row('C20','needs-rework','Actual original asymmetric clock/tram/source stone damage and material diversity; not broad all-object historical causality/repair acceptance.',neutral=ND,macro=PL),
 row('C30','needs-rework','Actual three physically attached overhead cable assemblies/5 original validated mounts/19 closed meshes, one rejected beam-intersecting pendant. No speculative fence; broader C30 detail and reference art remain unaccepted.',macro=('compact-cable-macro.png','Current actual source-supported cable and fitting close view.'),**{'near-far':('compact-hero.png','Current actual sparse overhead cable source within original station.')}),
 row('M01','needs-rework','Native inventory lists actual material dimensions and channel presence, source legacy nine full roles; not every scene material has a complete independent physical AO/height set.',**{'material-inventory':MI, 'macro':LG}),
 row('M02','needs-rework','Actual source full768 and #395 physical 177 selected mesh recession; complete material reference texture still pending.',macro=MS,**{'near-far':M}),
 row('M03','needs-rework','Actual different source roles under neutral rotating light; natural variation visible but numerical reference similarity is not established.',neutral=ND,macro=PL),
 row('M04','needs-rework','Actual rotating directional lights change metal highlights and source roughness maps, on restoration exact; all source metal families not visually accepted.',**{'rotating-light':LR,'macro':RC}),
 row('M05','needs-rework','Actual immutable world-metric UVs, sleeper grain orientation and continuous rail arclength; full all-surface physical texel scale audit pending.',macro=RW,**{'near-far':M}),
 row('M06','needs-rework','Actual #395 physical localized directional mineral erosion and lime tears; not complete causal damage on all material and model classes.',macro=ML,neutral=ND),
 row('M07','needs-rework','Actual source role close and rotating-light test, original behind and side geometry from inspection; all lower/edge ageing not independently verified.',macro=RF,inspect=I,**{'rotating-light':LR}),
 row('M09','needs-rework','Actual UV/rest sampled phase distribution and 3D city varied geometry through source audit; tiled macro periods not fully eliminated.',**{'repeat-audit':('legacy-native-r16.json','Actual phase-bin and world-rest ranges by physical role.'),'macro':LG}),
 row('M10','needs-rework','Actual #395 26 closed annular lime shell tears supported by original mineral base; original rectangular shell outline and soft material remain; no lath claim.',macro=ML,neutral=MN),
 row('M11','needs-rework','Native iron/crown/clock bronze different channels and independent rotating lights; reference microhighlight/transitions still unapproved.',macro=RC,**{'rotating-light':LR}),
 row('M13','needs-rework','Actual original sleeper metric grain and wetness, neutral rotating source role; full wood geometry/axis diversity not established.',macro=RW,**{'rotating-light':LR}),
 row('M14','needs-rework','Actual retained source roof glass transparency and independent alpha map, real geometry+rotating light; physically complete refraction/fracture not proven.',macro=GL,**{'rotating-light':LR,'inspect':I}),
 row('M17','needs-rework','Actual rooted branched ivy geometry and source leaf motion; moss/varied growth across material joints remains incomplete.',macro=IL,inspect=EX),
 row('M18','needs-rework','Nine actual source map channels, isolated neutral and directional-light rotation; complete every scene material visual check remains open.',neutral=LG,**{'rotating-light':LR}),
 row('L01','observed-pass','Actual canonical hero camera/phase/exposure and renderer transform fixed, frozen reference hashes and masks unchanged; passage scoped to recorded native captures.',**{'frozen-contract':F,'matched-hero':H}),
 row('L03','observed-pass','Actual eight independent source/optics ON/OFF and exact restoration with unchanged predeclared masks; zero spill flags, scoped selected hero.',**{'source-ab':A,'semantic-mask':A}),
 row('L04','needs-rework','Actual frozen region masks, thumbnail and grayscale; Actual independently corrected booth warmth clears original threshold; cold city aperture cool fraction remains HOLD/REGION_COOL, no global compensation or widened threshold. Dark arch contrast also still artistically different.',**{'semantic-mask':A,'grayscale':GS,'thumbnail':TH}),
 row('L05','needs-rework','Actual localized source differential and physical recessed dark stone macro; all shadow penumbra/contact ranges not measured.',macro=LG,**{'source-ab':A}),
 row('L06','needs-rework','Actual metal microhighlight changes under rotated native directional light; completeness across real world sources/other objects remains open.',macro=RC,**{'rotating-light':LR}),
 row('L07','needs-rework','Actual local lamp/hero controlled exposure and no broad spill; brightness balance and warmth still no owner acceptance.',**{'matched-hero':H,'local-light':IK}),
 row('L08','needs-rework','Actual grayscale and native material close; local palette improved but shadow material legibility still differs from owner reference.',grayscale=GS,macro=LG),
 row('L09','needs-rework','Actual original sky/moon and silver water reflection with independent source pair; no final visual parity and exact cloud density review.',**{'matched-hero':H,'source-ab':A}),
 row('L10','needs-rework','Actual physical lamp, localized pane scatter and reflection source difference; Actual local warm pane source clears unchanged booth threshold, direct emitter dependency/blocked ray/phase sync verified; reference appearance and true glass transport still incomplete.',**{'local-light':IK,'source-ab':A,'macro':K}),
 row('L11','needs-rework','R16 preserved 23 actual recessed local fixture rooms, five colors/powers, exact three local source A/B, 0 outside actual projected aperture/water. Far warm count closer but exceeds owner reference and mean warm red remains lower; art still not accepted.',**{'near-far':('window-compact-deep.png','Native far city physical interiors.'),'local-light':('window-qa.json','Actual independent local room A/B and mask proof.')}),
 row('L12','observed-pass' if wb else 'needs-rework',('Actual ray-tested moon→wet patch→nearby lower kiosk panel reflected source, local cone energy from Fresnel and bounded geometry; independent effective A/B and exact restoration. Scope this one physical source only, not global GI.' if wb else 'Actual geometrically ray-tested local wet-face source added; independent native A/B not sufficiently effective/localized to establish criterion. Full physically integrated tertiary bounce remains incomplete.'),**{'local-light':WD,'source-ab':A}),
 row('A01','observed-pass' if af else 'needs-rework',('Actual metric height/distance/four-tier extinction on above-water meshes and virtual reflection path; depth diagnostic, exact independent on/off/on and uniform negative. Limited to recorded source rays/views; direct air path on water remains HOLD.' if af else 'Actual source fog integrated but one or more metric independent controls not established; direct surface air path remains HOLD.'),depth=('fog-deep-debug.png','Actual native depth, height and extinction encoded on source geometry.'),**{'matched-hero':H,'walkthrough':WF}),
 row('A02','observed-pass' if arain else 'needs-rework',('Actual three deterministic wind paths, varying speed/phase, independent local source light interaction in rain pixels and exact source return. Local bounded approximation, not all-scene dynamic light occlusion.' if arain else 'Actual source motion and local illumination integrated, but independent native local-source interaction gate incomplete.'),motion=WF,**{'local-light':WF}),
 row('A03','observed-pass' if ac else 'needs-rework',('Actual 750 static geometric first contacts, independently ray-audited aperture/roof, all eight actual edge runoff anchors barycentric/plane-checked, native normal phases zero leakage and negative bypass detects leakage then clears. Scope bounded static station mesh only.' if ac else 'Actual roof ray source and runoff integrated but one or more independent anchor/contact/negative controls failed.'),motion=WF,contact=WF),
 row('A04','needs-rework','Actual 3D branched rooted ivy and isolated three motion phases; further moss/plant diversity and root contact not complete.',macro=IL,motion=EX),
 row('A05','needs-rework','Actual separate rain/ivy/water and source phases/keyboard walkthrough; no full mechanism/cable secondary motion inventory.',motion=EX,walkthrough=W),
 row('A06','needs-rework','Actual independent micro/wet shader and source water motion; no fully animated local runoff droplets along all surfaces.',motion=W,**{'rotating-light':LR}),
 row('Q02','needs-rework','Actual derived thumbnail, grayscale, silhouette, depth and detail-density map; current R16 optimized frame diagnostic not full pre-Atlas art acceptance.',thumbnail=TH,grayscale=GS,silhouette=SI,depth=DD,**{'detail-map':DM}),
 row('Q06','needs-rework','Actual native motion, portrait and HQ/compact frame comparisons; continuous temporal aliasing and physical iPhone absent.',motion=W,portrait=P,regression=B),
 row('Q10','needs-rework','All five protected hashes unchanged. Current R16 has no verified owner acceptance for exact SHA; no user-facing intermediate release.',**{'owner-scope':OS,'regression':B}),

 row('C16','needs-rework','Exact #372 four actual tiers, 33 houses plus dome/towers; source silhouette and native close view, edge density and full artistic equivalence open.',silhouette=SI,depth=DD,macro=CI),
 row('C17','needs-rework','Actual deep city arcade and terrain supports, native depth and walkthrough; not complete all-city art acceptance.',neutral=ND,depth=DD,walkthrough=W),
 row('C18','needs-rework','R16 preserved actual arched recessed room geometry, folded curtains, lamp, rear walls and original 865 windows. Source cavities and contacts verified; full close visual quality of all windows not yet accepted.',macro=('window-compact-close.png','Native physical recessed arch room and actual lamp source.'),**{'local-light':('window-qa.json','Actual independent local room A/B with fixed geometry/receiver.')}),
 row('C19','needs-rework','Actual tiered city source and selective batch pixel comparison; full true LOD transitions and mobile device performance not established.',**{'near-far':M,'optimization':B}),
 row('C22','needs-rework','Exact #371 seven closed cast sections, true bevels, 18 lugs, 8 scrolls, rear, independent glass and authentic dial. Native macro and orbit; reference texture richness still below target.',macro=CL,inspect=I),
 row('C23','needs-rework','Exact #371 12 numerals,60 ticks,2 hands,7 shards,13 cracks and true enamel aperture. Actual terrain support verified by projected triangle clipping and module support query; complete rubble contact/visual parity pending.',macro=CL,contact=C0),
 row('L02','needs-rework','Actual source differential rerun and physically motivated local warmed lamp at flame center, with no global flood; reference booth warmth still unapproved.',**{'local-light':L,'source-ab':A}),

 row('C21','needs-rework','Actual source-derived tram,kiosk,clock and city functional detail, interior and visible hardware; other object classes remain unreviewed.',neutral=S,inspect=I),
 row('C24','needs-rework','Exact #370 integrated source donor shell, 72 closed deformed panels, frames, real openings and fittings. Native in-city macro and orbit; artistic richness unapproved.',neutral=S,macro=T,inspect=I),
 row('C25','needs-rework','Actual 13 source mesh hashes, source pose, 30 opening rays and 4 broken-window rays; source contacts submerged in R5, full support narrowphase unfinished.',contact=C0,inspect=I,macro=T),
 row('C26','needs-rework','Exact #367 integrated kiosk geometry, ribbed roof, fine frames, interior and real emitter anchor; full local-contact audit and parity open.',macro=K,inspect=I,**{'local-light':L}),
 row('M08','needs-rework','Actual sourceMetres, legacyRest and source UV sampled in native macro/orbit/return; not all model classes covered.',**{'near-far':M,'inspect':I,'regression':B}),
 row('M12','needs-rework','Tram real repair panels, seams, fasteners and source-metric layered ageing; not all metal history and labels validated against reference.',macro=T,inspect=I),
 
 row('Q04','needs-rework','Actual source roots and selected components in both orientations; full every-object audit and physical iPhone remain open.',inspect=I,regression=B),

 row('C01','needs-rework','Actual fixed matched pose and responsive portrait, but reference composition and edge dominance not fully matched.',**{'geometry-overlay':O,'matched-hero':H,'portrait':P}),
 row('C03','needs-rework','Actual common arclength rail curve and R4 roof, arch perspective; ideal reference perspective not yet matched.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C27','needs-rework','Actual irregular near cobbles grounded on deck, close macros and grade probes; complete shore erosion and relief remain incomplete.',macro=M,contact=C0,neutral=N),
 row('C28','needs-rework','Actual grounded planks, stones and rail sleepers; not full debris-support pairwise narrowphase.',contact=C0,macro=M),
 row('C29','needs-rework','New shared 1.44m gauge, rusted thin corroded closed sections, real sleepers and local grade raycasts; finer fracture/corrosion details remain.',macro=N,contact=C0),
 row('M15','needs-rework','Actual wet contact attenuation on low world-rest materials plus depth; no full varied historical runoff or waterline sediment gate.',macro=M,contact=C0),
 row('M16','needs-rework','Localized dark wet contact shader retained material state; rust runoff/moss/wood transition not independently complete.',macro=M,contact=C0),
 row('W01','observed-pass' if w01 else 'needs-rework',('Actual geometric depth receptor shows varying submerged depth and actual screen-space Snell valid fraction; real graded cobbles/rails, effective transmission A/B exact restoration. Scope recorded native water region, refraction approximation not full ray tracing.' if w01 else 'Actual below-water RGB/depth, physical relief and refraction approximation, but current sampled diagnostics do not establish complete depth/visibility criterion.'),depth=D,macro=M,contact=C0),
 row('W02','observed-pass' if w02 else 'needs-rework',('Actual water shader debug Fresnel encoded mean is greater at hero grazing angle than near and close, real transmission/reflection independently changed and restored in near view. Scope recorded native views and walkthrough, not full global fluid solver.' if w02 else 'Actual Fresnel debug and native near/far/close refraction, but sampled directional/visibility relation not sufficient for criterion.'),**{'near-far':M,'walkthrough':WD}),
 row('W03','needs-rework','Exact #376 five gravity and seven capillary aperiodic world-metric packets; native near/close phases and actual controlled rain. Full local fluid deflection and visual repetition acceptance remain open.',**{'macro':M,'motion':W,'near-far':H}),
 row('W04','needs-rework','Actual #376 real planar reflector, depth-resolved Fresnel and lamp/moon microfacet glints; original frozen source masks validated, near A/B. Artistic reference reflection richness open.',**{'reflection-ab':A,'semantic-mask':A}),
 row('W05','needs-rework','Projected reflection broken by real depth/normal ripple, source glints and rain fronts; full material-dependent reflector blur and obstacle shadow proof unfinished.',**{'reflection-ab':A,'motion':W}),
 row('W06','needs-rework','Actual below-water terrain and wetline contact on existing props; no full water-object cross-section narrowphase.',contact=C0,depth=D,walkthrough=W),
 row('W07','needs-rework','Local wave attenuation near registered anchors; actual phase movement. Full dynamic fluid boundary and clipping negatives not demonstrated.',contact=C0,motion=W),
 row('W08','needs-rework','Real cobbles, sleeper grade and grounded timber visible through water; shore geometry and complete debris physical audit still open.',contact=C0,macro=M),
 row('W09','observed-pass','Eight independently masked frozen source/reflector A/B pairs rerun; all eight exact on restoration and no source spill flags. Scope selected hero only.',**{'reflection-ab':A,'source-ab':A}),
 row('Q01','observed-pass','Exact reference and settled native R15 local tram-art-off and earlier exact source-off baseline hashes, frozen pose/time/exposure and candidate SHA anchored; no artistic similarity claim.',**{'frozen-contract':F,'matched-hero':H}),
 row('Q03','needs-rework','Native close/far, neutral macro, orientation and sampled route; continuous traversal and full macro inventory pending.',**{'near-far':M,'macro':N,'walkthrough':W,'portrait':P}),
 row('Q05','needs-rework','551/551 conservative route clear, old12 clock/plank local surface intersections removed; selected .842759m vs .9m comfort target FAIL, .602759m surplus over .24m radius. Not full all-body physics.',contact=C0,walkthrough=W),
 row('Q07','needs-rework','Actual HQ/compact and near batch gates; full all-object mobile LOD and independent run-time GPU performance not proved.',optimization=B,**{'near-far':M}),
 row('Q08','needs-rework','Actual identical matched HQ/compact and near batch comparator; no complete separate macro comparison every LOD/animation.',optimization=B,regression=B,macro=N),
 row('Q09','observed-pass','Real offline native landscape/portrait and actual time-distinct motion, no physical iPhone claim.',**{'native-proof':C0,'motion':W,'portrait':P})
]
for r in rows:
 for kind,item in r['evidence'].items():evidence_kind(R,item,kind)
m={'schema':1,'standard_catalog_sha256':digest(C),'scene_id':'A02-REF-ARCH-R16','reviewer':'Dot scoped native evidence evaluator; not owner aesthetic reviewer','owner_scope':'Owner requested all 85 criteria before screenshots. Only scoped actual R16 review. Tower/Abyss protected; no modification.', 'artifact':ev('Drowned-City-Surface-Forge-compact.html','Exact native R16 compact.'),'frozen_reference_contract':ev(*F),'owner_art_v2_manifest':ev('owner-art-v2-manifest-private.json','V2 native manifest; private source stays local.'),'feature_inventory':{k:{'state':'present','reason':'Existing R8 preserved feature; inventory not rule acceptance','evidence':ev(*C0)}for k in catalog['features']},'protected_versions':{n:ev(f,'Exact read-only protected baseline, never modified')for n,f in {'A03-Abyss':'baseline/approved-baseline-A03-pressure.html','A01-Tower-R1':'baseline/Storm-Tower-R1.html','A01-Tower-R1-HQ':'baseline/Storm-Tower-R1-HQ.html','A01-Tower-R2':'baseline/Storm-Tower-R2.html','A01-Tower-R2-HQ':'baseline/Storm-Tower-R2-HQ.html'}.items()},'rule_reviews':rows}
res=evaluate(m,R,v2_script=R/'qa/art_acceptance.py')
json.dump(m,open('owner-standard-review-r16-private.json','w'),indent=2)
pub={'status':res.get('status'),'reason':res.get('reason'),'canonical_result':res,'catalog_sha256':m['standard_catalog_sha256'],'artifact_sha256':sha,'applicable':len(rules),'reviewed':len(rows),'reviewed_observed_pass':sum(r['status']=='observed-pass'for r in rows),'reviewed_needs_rework':sum(r['status']=='needs-rework'for r in rows),'unreviewed_ids':sorted(set(rules)-{r['id']for r in rows}),'reviews':[{'id':r['id'],'status':r['status'],'observation':r['observation'],'evidence_sha256':{k:v['sha256']for k,v in r['evidence'].items()}}for r in rows],'scope':'Actual 85-rule inventory: technical observed-pass scoped only; unmet/negative findings needs-rework. No owner acceptance. All five protected baseline hashes checked read-only; untouched R15/source branch. No owner-facing screenshots before full verified criteria.'}
json.dump(pub,open('owner-standard-summary-r16.json','w'),indent=2)
print(json.dumps({k:v for k,v in pub.items()if k!='reviews'},indent=2))
