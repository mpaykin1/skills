from pathlib import Path
import json,hashlib,sys
root=Path(__file__).resolve().parent.parent
folder=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'owner-reference-standards'))
from check_reference_standards import evaluate,evidence_kind,digest
catp=root/'owner-reference-standards/standards.json';cat=json.load(open(catp));rules={r['id']:r for r in cat['rules']}
def ev(file,obs):
 p=(folder/file).resolve();return {'path':str(p.relative_to(root)),'sha256':digest(p),'observation':obs}
def row(i,status,obs,**pairs):
 assert set(pairs)==set(rules[i]['required_evidence']),i
 return {'id':i,'status':status,'artifact_sha256':sha,'observation':obs,'evidence':{k:ev(v[0],v[1])for k,v in pairs.items()}}
artifact='Drowned-City-Surface-Forge-compact.html';sha=digest(folder/artifact)
H=('hero-on.png','True frozen native R4 hero, physical geometry and lights.')
O=('geometry-overlay.png','Actual edge overlay of selected 3D scene nodes at identical camera.')
P=('portrait-ref-0.png','Native 390x844 actual scene, responsive initial view.')
N=('geometry-neutral.png','Actual visible world meshes in gray neutral rendering, instanced foliage retains tint; no reference painting.')
S=('geometry-silhouette.png','Actual visible 3D mesh silhouette, no input illustration.')
D=('geometry-depth.png','Actual linear camera-depth shader on world objects, instanced transforms included.')
T=('private-thumbnail-pair.png','Local-private independent reference and native thumbnail at same diagnostic resolution.')
G=('private-grayscale-pair.png','Local-private reference and native grayscale comparison.')
W=('art-native-proof-r3.json','Nine actual rendered route poses and macro/neutral/rotating-source evidence; not continuous physical key-walk.')
R=('proof-reference.json','Actual offline native runtime 3 poses each, touch and exact camera return; sampled conservative contact evidence.')
B=('batch-touch-proof.json','Actual merged owner tap evidence and draw-call comparison.')
A=('art-review-r4-receipt.json','Frozen actual local ON/OFF masks, semantic diagnostic results and material observations.')
Q=('pixel-proof-r4.json','Actual HQ/compact and batched/unbatched matched image SSIM/RGB difference.')
NF=('near-far-montage.png','Actual hero and near route images from same scene.')
F=('frozen-art-contract-r4.json','Exact reference SHA, candidate FOV/pose/time/exposure, predeclared normalized landmarks and masks.')
MI=('material-inventory-r4.json','Actual runtime material roles and counts; not all PBR maps separately proven.')
C=('proof-reference.json','Conservative mesh-part clock/pier and rubble AABB result and route checks.')
MC=('macro-clock-neutral.png','True isolated clock neutral-light macro with cast upper crown and genuine broken dial.')
MS=('macro-stone-neutral.png','True neutral macro of closed irregular dressed stones, capital and plaster shell.')
MA=('macro-arch-neutral.png','Actual separate radial arch blocks and structural spandrel through opening.')
MR=('macro-roof-neutral.png','Actual heavy truss webs and physically modeled riveted gusset joints.')
MT=('macro-tram-neutral.png','Actual original tram model and neutral material, not reference illustration.')
MK=('macro-kiosk-neutral.png','Actual original booth thin framing and interior neutral-light macro.')
MCI=('macro-city-neutral.png','Actual isolated city building with variable windows and modest geometry.')
rows=[]
rows+= [
 row('C01','needs-rework','Frozen FOV57/96 and both orientations are actual, but portrait composition still crops some edge dominants; no full artistic framing parity.',**{'geometry-overlay':O,'matched-hero':H,'portrait':P}),
 row('C02','needs-rework','Normalized landmarks and actual overlay are measured; clock moved right to eliminate 157 conservative intersections, so composition tradeoff vs left target persists.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C03','observed-pass','Actual curved rails and linked arch/roof structures establish physically consistent perspective in this scoped hero; target vanishing point not asserted exact.',**{'geometry-overlay':O,'matched-hero':H}),
 row('C04','observed-pass','Native linear depth and geometry overlay show near pier/clock, intermediate tram/booth, far multi-tier city with actual occlusion.',**{'depth':D,'geometry-overlay':O}),
 row('C05','needs-rework','Open central route and real negative space remain, but clock/booth touch in projection and nearest arch appears too narrow/dark against reference.',**{'silhouette':S,'matched-hero':H}),
 row('C06','needs-rework','Thumbnail and grayscale show localized warm booth, cold city aperture and quiet dark floor; hierarchy not identical and stone/clock larger than target.',**{'thumbnail':T,'grayscale':G}),
 row('C07','needs-rework','Actual neutral geometry confirms all new masonry/steel mass, not texture cards, yet remote city and other original props remain simplified; neutral foliage tint retained.',**{'neutral':N,'silhouette':S}),
 row('C08','needs-rework','Nine actual rendered route poses show changing parallax and no observed central collision; continuous player input and full wall coverage untested.',**{'walkthrough':W,'matched-hero':H}),
 row('C09','observed-pass','R4 genuine open arches, closed layered piers, molded base/capital, dressed spandrel and deep intrados visible under real neutral inspection.',**{'neutral':N,'macro':MA}),
 row('C10','observed-pass','99 actual tapered structural voussoirs and 250 layered band pieces with bevel relief and a physical arch aperture, verified by neutral macro and overlay.',**{'macro':MA,'geometry-overlay':O}),
 row('C11','observed-pass','Four physical heavy trusses with deeper radial/diagonal webs, real longitudinal/secondary bracing and actual bolted joints, visible neutral.',**{'neutral':N,'macro':MR}),
 row('C12','needs-rework','168 real rivets and triangular gusset plates model joints. Weld seam details, full parametric connection graph and negative joint-break tests remain missing.',**{'macro':MR,'inspect':W}),
 row('C13','needs-rework','Stone and steel exhibit actual volume and chamfer; canopy glass remains thin triangle geometry without verified layered thickness.',**{'macro':MR,'inspect':W}),
 row('C14','needs-rework','9 surviving physical panes and 117 missing, attached glazing bars; actual fragment edge thickness, warping and broken-glass optical closeups remain incomplete.',**{'macro':MR,'inspect':W}),
 row('C15','observed-pass','All four pier faces full height individually dressed, 873 ashlar blocks and layered capitals/base, irregular clips/real gaps/186 surviving plaster shells; no prior circular patch topology.',**{'macro':MS,'neutral':('neutral-stone-full.png','Actual full-height isolated stone pier under neutral light.')}),
 row('C16','needs-rework','Multiple city tiers and families are real, cupola relocated toward right, but individual façade sculpture and parapets/downspouts remain simpler than reference.',**{'silhouette':S,'depth':D,'macro':MCI}),
 row('C17','needs-rework','Real open waterfront arcade and 3D depth remain; no full separate street-network creation or side-camera city coverage this pass.',**{'neutral':N,'depth':D,'walkthrough':W}),
 row('C18','needs-rework','221 windows of varied families and 25 warm lights, but no complete room/curtain detail audit.',**{'macro':MCI,'local-light':A}),
 row('C19','needs-rework','Near architecture truly richer than distant silhouettes; owner-preserving batching works, but no distance-dependent geometry LOD staged for new masonry.',**{'near-far':NF,'optimization':Q}),
 row('C20','needs-rework','Actual variable courses, arch bands and uneven canopy joints, but tram and booth weathering is still too regular.',**{'neutral':N,'macro':MA}),
 row('C21','needs-rework','Actual selected props have true geometry and volumes, but not all hooks, doors and internal fittings individually verified.',**{'neutral':N,'inspect':W}),
 row('C22','needs-rework','Attached original cast crown, bronze rings/lugs, glass fractures and recessed dial; still limited historic cast ornament and exterior corrosion.',**{'macro':MC,'inspect':W}),
 row('C23','needs-rework','Pairwise conservative mesh AABB overlaps with nearby pier corrected 157 to zero; all 25 clock/rubble AABBs clear. This is not independent supporting-ray contact or exact face fracture QA.',**{'macro':MC,'contact':C}),
 row('C24','needs-rework','Original windows/frames and interior retained; R4 moved/scaled tram, no new complete door/panel deformation master this pass.',**{'neutral':N,'macro':MT,'inspect':W}),
 row('C25','needs-rework','Tram remains partially submerged and inclined, actual dark openings/interior, but waterline/contact/door section mechanics not fully verified.',**{'contact':C,'inspect':W,'macro':MT}),
 row('C26','needs-rework','Booth frames, dome, interior objects and actual localized source pass; macro timber/metal finish still below reference.',**{'macro':MK,'inspect':W,'local-light':A}),
 row('C27','needs-rework','R4 continuous radial rock deformation and softened shared normals plus actual planks; geometry improved, complete rubble-pair contact and shore erosion remain.',**{'macro':('macro-water.png','Actual close water/rail/rubble render.'),'contact':C,'neutral':N}),
 row('C28','needs-rework','Three real partially submerged broken sleeper planks, clock and 25 rubble contact boxes; no complete interfragment support/contact physics audit.',**{'contact':C,'macro':('macro-water.png','Actual foreground debris and water close view.')}),
 row('C29','needs-rework','True closed continuous corroded rail profiles and 124 fasteners, actual debris sleepers; full wetline and low-relief floor contact not verified.',**{'macro':('macro-rail-neutral.png','Actual entire selected curved rail assembly.'),'contact':C}),
 row('C30','needs-rework','Actual varying columns, arch-depth structural forms and rails, but more ruined posts/wires and local waterfront details remain.',**{'near-far':NF,'macro':MR}),
 row('M01','needs-rework','Actual named material inventory and map generation exists; separate all-channel AO/height/albedo dry/wet audit absent.',**{'material-inventory':MI,'macro':MS}),
 row('M02','needs-rework','Stone large courses, chips and fine texture real; temporal/spatial detail still lower than reference and some capital faces stretch.',**{'macro':MS,'near-far':NF}),
 row('M03','needs-rework','Neutral macro shows mineral color variation, but capital stone UV resembles stretched wood; material variety insufficient.',**{'neutral':N,'macro':MS}),
 row('M04','needs-rework','Two actual neutral light angle macros of stone show changing illumination and physical rough surface; not every material has separate specular/roughness proof.',**{'rotating-light':('rotating-stone.jpg','Actual same inspected stone camera, two rotated neutral directional sources.'),'macro':MS}),
 row('M06','needs-rework','Stone chips now physical corner relief and thin noncircular surviving plaster fragments, however weathering and roof rust causes remain only partial.',**{'macro':MS,'neutral':N}),
 row('M07','needs-rework','Real changed stone face normals and 4-sided geometry survive neutral source rotation; full material-edge aging and glass microflake evidence absent.',**{'macro':MA,'inspect':W,'rotating-light':('rotating-arch.jpg','Actual same arch camera and two neutral source directions.')}),
 row('M08','needs-rework','weatherRest source-to-isolate invariant for stone and arch and tram (nonzero attributes). Other material roles lack this proof; no universal claim.',**{'near-far':NF,'inspect':W,'regression':Q}),
 row('M09','needs-rework','Distinct source deterministic stone deformation/seed variation and native repeatability shown; no exhaustive UV/window motif repetition audit.',**{'repeat-audit':W,'macro':MS}),
 row('L01','observed-pass','Frozen actual hero pose/FOV/time/exposure and exact reference hash recorded before local source A/B and metrics.',**{'frozen-contract':F,'matched-hero':H}),
 row('L02','observed-pass','Three independent physically localized light sources measured at fixed pose; no global exposure or fill change, all source re-on images identical.',**{'local-light':A,'source-ab':A}),
 row('L03','observed-pass','Frozen local source masks: kiosk 9179 / 152 outside; cold arch 77152 / 0; cold tram 52062 / 689. All below 0.15 spill limits and re-on exact.',**{'source-ab':A,'semantic-mask':A}),
 row('L04','observed-pass','Regional and semantic diagnostic thresholds clear for this exact hero; not an artistic parity claim, shadow still brighter than original.',**{'semantic-mask':A,'grayscale':G,'thumbnail':T}),
 row('Q01','observed-pass','Exact owner original authorized SHA, exact R3 base and current R4 SHA; distinguish actual measurements and design inference.',**{'frozen-contract':F,'matched-hero':H}),
 row('Q02','observed-pass','Native small/grayscale/silhouette/depth and candidate edge map generated and descriptive detail metrics computed, not a parity score.',**{'thumbnail':T,'grayscale':G,'silhouette':S,'depth':D,'detail-map':('r4-native-detail-map.png','Actual candidate luminance gradient detail map, no private original art pixels.')}),
 row('Q03','needs-rework','Native hero, near and per-material macros, 9 sampled route views and portrait checked; continuous player-control traversal and every macro role not complete.',**{'near-far':NF,'macro':MS,'walkthrough':W,'portrait':P}),
 row('Q04','needs-rework','Three important prop types pass real 6-sided taps both orientations and three merged architectural targets; not every object independently tested.',**{'inspect':R,'regression':Q}),
 row('Q05','needs-rework','551 route AABB probes and 9 actual sampled camera poses clear, clock mesh-part conservative overlap corrected + 25 rubble AABB checks. Not full narrowphase/continuous body-world physics.',**{'contact':C,'walkthrough':W}),
 row('Q06','needs-rework','Distinct native timed frames and two orientations, exact HQ/compact gates; physical iPhone/per-frame thin geometry shimmer not tested.',**{'motion':R,'portrait':P,'regression':Q}),
 row('Q07','needs-rework','Actual near merge and HQ/compact pass with low image difference; new real geometry raises tris and no physical-device LOD optimization yet.',**{'optimization':Q,'near-far':NF}),
 row('Q08','needs-rework','Three actual matched HQ/compact same poses/phase and near-batch image gate pass; no full HQ-versus-compact macro/LOD-transition audit.',**{'optimization':Q,'regression':Q,'macro':MS}),
 row('Q09','observed-pass','Native offline file two orientations, actual animated temporal frames and taps, zero JS/WebGL or HTTP errors; software browser only.',**{'native-proof':R,'motion':R,'portrait':P}),
]
# No untested rule is populated. Feature inventory states existence, not success.
reasons={'architecture':'real five masonry arch bays/columns and roof trusses','clock':'actual selected bronze clock with crown and fracture','core':'autonomous live renderer','fog':'actual depth fog and ground mist visible','glass':'actual booth/vehicle/roof glass and missing panes','kiosk':'actual selected booth','metal':'actual rusted rail/tram/roof metal','moving':'actual time-distinct frames and water/rain/vines','props':'actual distinct tram/clock/kiosk/debris','rails':'actual closed curved rail twin profile','rain':'750 actual rain streak lines','rubble':'actual irregular stones and timber near clock/rail','sky':'actual cold procedural moon and sky','tram':'actual slanted original tram donor','vegetation':'actual foliage and rooted ivy','water':'actual planar Reflector and animated ripple field','wet':'actual wet waterline and reflective surface context','wood':'actual plank and booth timber material'}
m={'schema':1,'standard_catalog_sha256':digest(catp),'scene_id':'A02-REF-ARCH-R4','reviewer':'Dot scoped native evidence reviewer, not owner art acceptance','owner_scope':'owner previously approved Tower/Abyss only; A02 R4 pending acceptance, partial standards evidence','artifact':ev(artifact,'Exact native R4 candidate.'),'frozen_reference_contract':ev(F[0],F[1]),'owner_art_v2_manifest':ev('owner-art-v2-manifest-private.json','Actual V2 manifest bound to same candidate; private reference stays local.'),'feature_inventory':{k:{'state':'present','reason':v,'evidence':ev('proof-reference.json','Actual native runtime state includes this feature inventory.')}for k,v in reasons.items()},'protected_versions':{},'rule_reviews':rows}
prot={'A03-Abyss':'abyss-viewport/Abyss-Pressure-Viewport-compact.html','A01-Tower-R1':'storm-tower-reference/Storm-Tower-compact.html','A01-Tower-R1-HQ':'storm-tower-reference/Storm-Tower-hq.html','A01-Tower-R2':'storm-tower-r2-accent/Storm-Tower-compact.html','A01-Tower-R2-HQ':'storm-tower-r2-accent/Storm-Tower-hq.html'}
for k,path in prot.items():m['protected_versions'][k]={'path':path,'sha256':digest(root/path),'observation':'Protected exact owner-approved version, unchanged.'}
# Independently validate every supplied evidence, even though global gate correctly blocks missing rows.
for r in rows:
 for kind,item in r['evidence'].items():evidence_kind(root,item,kind)
result=evaluate(m,root,v2_script=root/'owner-art-review-v2/art_acceptance.py')
json.dump(m,open('owner-standard-review-private-partial.json','w'),indent=2)
missing=sorted(set(rules)-{r['id']for r in rows})
pub={'status':result['status'],'reason':result.get('reason'),'catalog_sha256':m['standard_catalog_sha256'],'artifact_sha256':sha,'applicable':len(rules),'reviewed':len(rows),'reviewed_observed_pass':sum(r['status']=='observed-pass'for r in rows),'reviewed_needs_rework':sum(r['status']=='needs-rework'for r in rows),'unreviewed_ids':missing,'reviews':[{'id':r['id'],'status':r['status'],'observation':r['observation'],'evidence_sha256':{k:v['sha256']for k,v in r['evidence'].items()}}for r in rows],'protected_hashes':{k:v['sha256']for k,v in m['protected_versions'].items()},'scope':'Actual locally verified partial review; all 85 applicable; no claim of owner-ready or full pass. Private paired review images and raw reference not published.'}
json.dump(pub,open('owner-standard-summary-r4.json','w'),indent=2)
print(json.dumps({k:v for k,v in pub.items()if k not in ['reviews','protected_hashes']},indent=2))
