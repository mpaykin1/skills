from pathlib import Path
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, binary_dilation
import numpy as np,json,hashlib,sys,collections
P=Path.cwd();base=P.parent/'drowned-city-reference-round16';sys.path.insert(0,str(base/'qa'))
from art_acceptance import semantic_masks,source_differential,photo,compare_light
sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
j=lambda f:json.load(open(f))
def rgb(f):return np.asarray(Image.open(f).convert('RGB'),dtype=np.float64)
def dist(A,B):
 a,b=rgb(A),rgb(B);assert a.shape==b.shape;d=np.abs(a-b);x=gaussian_filter(a,(1.5,1.5,0));y=gaussian_filter(b,(1.5,1.5,0));v=gaussian_filter(a*a,(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,(1.5,1.5,0))-x*y
 return {'ssim':float((((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))).mean()),'maxChannelError':int(d.max()),'mae':float(d.mean()),'changed3':int((d.max(2)>=3).sum()),'changedAny':int((d.max(2)>0).sum()),'px':int(a.shape[0]*a.shape[1])}
def ev(f):return {'path':str(f),'sha256':sha(f)}
def record(name,ok,detail):controls[name]={'pass':bool(ok),'data':detail};return ok
f=j(base/'frozen-art-contract-r16.json');lc=j(base/'local-source-contract.json')
assert f['reference_sha256']=='b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239'
exactRef=base/'private/IMG_7683(2).jpeg';assert sha(exactRef)==f['reference_sha256']
R={k:j('proof-'+k+'.json')for k in ['compact','hq','portrait','base','reon']};C=R['compact'];A=j('audit-fabric.json');controls={}
record('fresh boots/artifact integrity',all(v['sha']==sha(v['file']) and v['state']['ready'] and not v['errors'] and not v['external']for v in R.values()),{k:{'sha':v['sha'],'viewport':v['viewport'],'times':v['times'],'errors':v['errors'],'external':v['external']}for k,v in R.items()})
record('exact OFF against immutable R16',R['base']['frames']['hero']==sha(base/'compact-hero.png'),{'expected':sha(base/'compact-hero.png'),'actual':R['base']['frames']['hero'],'baselineHTML':sha(base/'Drowned-City-Surface-Forge-compact.html'),'method':'new cold URL roof-base loads old physical geometry and regenerates optics and rain; native bytes compared directly'})
record('exact independent cold reON',all(R['reon']['frames'][k]==C['frames'][k]for k in ('hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro')), {k:[C['frames'][k],R['reon']['frames'][k]] for k in ('hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro')})
protected={k:C['state'].get(k)==R['base']['state'].get(k)for k in ['arch','surface','route','asset','clockTerrain','clockPier','clockRubble','cables','windows','tramMaps','legacyMaps','tramArt','debris','bank','masonry','cityBatch','wetBounce','localContrast','staticBatch']}
record('existing scene semantic state',all(protected.values()),protected)
gates=[]
for p in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair'],lc['warm']]:
 n=p['source_id'];key='warm' if p==lc['warm'] else n
 d=source_differential('.',p|{'fixed_camera_time_exposure':True,'on':ev('compact-hero.png'),'off':ev('compact-'+key+'-off.png')});d['restored']=C['source'][key]['exact'];gates.append(d)
record('eight frozen source gates and additional warm control',all(not d['flags'] and d['restored']for d in gates),gates)
record('real visual changes roof-only pass',all(dist('compact-'+k+'.png','base-'+k+'.png')['changed3']>0 for k in ('hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro')),{k:dist('compact-'+k+'.png','base-'+k+'.png')for k in ('hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro')})
hq={k:dist('compact-'+k+'.png','hq-'+k+'.png')for k in ('hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro','glass-face','glass-open','glass-opaque')+tuple('bearing-side-'+str(i)for i in range(6))}
record('Atlas HQ vs compact',all(v['ssim']>=.995 for v in hq.values()),hq)
batch={}
for k in ['hero','bearing-close','glass-close']:batch[k]=dist('compact-'+k+'.png','compact-nonmerged-'+k+'.png')|{'exactReOn':C['source']['batch-'+k]['reonExact']}
record('new opaque group merge error gate and all source tuples',all(x['ssim']>=.999 and x['exactReOn']for x in batch.values()) and all(z['pass']for z in A['batchExact']),{'images':batch,'counts':C['state']['roofBatches'],'sourceTuples':sum(x['totalCornerAttributeTuples']for x in A['batchExact'])})
record('glass materially transparent, not painted',all(R[k]['glassControl']['threeDistinct'] and R[k]['glassControl']['exact']for k in ['compact','hq','portrait']) and all(x['intercept']==3 and x['open']==2 for x in A['glassRays']),{k:{'normalVsAbsent':dist(k+'-glass-face.png',k+'-glass-open.png'),'normalVsOpaque':dist(k+'-glass-face.png',k+'-glass-opaque.png'),'control':R[k]['glassControl']}for k in ['compact','hq','portrait']})
record('actual touch/orbit/return',all(R[k]['touch'] and R[k]['touch']['restored'] and len(set(R[k]['touch']['shots']))==6 for k in ['compact','portrait']) and all(R[k]['orbit']['restored']and len(set(R[k]['orbit']['shots']))==6 for k in ['compact','hq','portrait']),{k:{'touch':R[k]['touch'],'orbit':R[k]['orbit']}for k in ['compact','hq','portrait']})
w=C['state']['weather'];wb=R['base']['state']['weather'];rainKeys=['count','triangles','roofTriangles','glassTriangles','glassIntercept','blocked','openWater','otherSolid','drips','narrowAudit','glassEdges','canopyFootprint']
record('rain regenerated and negative',w['blocked']!=wb['blocked'] and w['glassTriangles']>wb['glassTriangles']and w['drips']>0 and w['narrowAudit']['mismatches']==0 and C['source']['rainNegative']['exact'] and C['source']['rainNegative']['leak']>0 and C['source']['roof-rain']['exact'] and C['source']['roof-rain']['changed'],{'old':{k:wb[k]for k in rainKeys},'now':{k:w[k]for k in rainKeys},'negativeLeak':C['source']['rainNegative']['leak']})
record('fog and source windows still effective',all(C['source'][k]['exact']and C['source'][k]['changed']for k in ['fog','windows']),{k:C['source'][k]for k in ['fog','windows']})
x=rgb('compact-hero.png');y=rgb('compact-windows-off.png');n=rgb('compact-water-mask.png');H,W=x.shape[:2];changed=np.max(abs(x-y),axis=2)>=3;m=np.zeros((H,W),bool)
for z in C['win']:
 x0,y0,x1,y1=z['bbox'];x0=max(0,int(np.floor(x0))-4);y0=max(0,int(np.floor(y0))-4);x1=min(W,int(np.ceil(x1))+5);y1=min(H,int(np.ceil(y1))+5)
 if x0<x1 and y0<y1:m[y0:y1,x0:x1]=True
water=binary_dilation((n[:,:,1]>205)&(n[:,:,1]>n[:,:,0]+55)&(n[:,:,1]>n[:,:,2]+55),iterations=3);out=int((changed&~(m|water)).sum())
record('window own projection plus reachable water only',out==0 and int(changed.sum())>40 and C['state']['windows']['rooms']==23,{'rooms':C['state']['windows']['rooms'],'changed':int(changed.sum()),'outside':out})
refSem=semantic_masks(exactRef,'base-hero.png',f['semantic_regions']);newSem=semantic_masks(exactRef,'compact-hero.png',f['semantic_regions']);globalLight=compare_light(photo(exactRef),photo('compact-hero.png'),f['frozen_light_tolerances'])
record('no new existing full-scene reference light flag',not globalLight['flags'] and set(newSem[1])<=set(refSem[1]),{'beforeFlags':refSem[1],'afterFlags':newSem[1],'global':globalLight})
record('roof physical joints and actual winding',all(not h['centerBlocked']and h['adjacentRimHits'] for h in A['bore']) and not A['badOriented']and not A['forbiddenHits']and not A['protectedHits']and not A['failures'] and all(n['displacedHits']==0 for n in A['negative']),{'closed':A['orientedCount'],'parts':A['source']['parts'],'triangles':A['source']['triangles'],'joints':A['allJoints'],'actualBores':len(A['bore']),'negative':A['negative'],'baseGeometry':A['before'],'baseSame':A['sameOriginal'],'rngSame':A['sameRng'],'opaqueAndSortedGlass':A['sourceBatch']})
artifact={'status':'SCOPED_NATIVE_VALIDATED' if all(c['pass']for c in controls.values())else'NEEDS_REWORK','scope':'A02 roof-only on exact R16; not owner acceptance, scene-85 completion, hardware FPS or physical iPhone','refSHA':f['reference_sha256'],'controls':controls,'failed':[k for k,c in controls.items()if not c['pass']]}
g=Path('proof-glass-inspection.json')
if g.exists():
 G=j(g);bad=not (G['artifact']==sha('Drowned-City-Surface-Forge-compact.html') and G['hit']['name'].startswith('Canopy fractured glass saddle') and G['selected']['selected']==G['hit']['name'] and G['restored'] and G['returnExact'] and not G['errors'] and not G['external'] and len(set(G['fullShots']))==6 and all(sha('glass-inspect-side-'+str(i)+'.png')==d for i,d in enumerate(G['fullShots'])))
 artifact['supplementalTargetedGlass']={'pass':not bad,'proof':G,'not_a_replacement_for_original_portrait_gate':True}
 artifact['candidateCriterionReview']={'C11':'NEEDS_REWORK: roof hierarchy is physical, return of lunar aperture exact, but unmatched lateral roof profile/glazed shoulder and edge density; owner atmospheric/luma discrepancy persists','C12':'NEEDS_REWORK: bolts, rivets, flanges, welds and 18 bores physically verified; natural-light macro remains too dark, large-root inspection does not give sufficient hardware detail','C14':'SCOPED_OBSERVED_PASS_CANDIDATE_PENDING_INTEGRATION' if not bad and controls['glass materially transparent, not painted']['pass'] and controls['roof physical joints and actual winding']['pass'] else 'NEEDS_REWORK','ownerApproval':False}
 artifact['knownContactLimit']={'newVsNewUndeclaredSurfacePairs':len(A['otherConnections']),'description':'Internal engineering contacts at continuous chord cap seams, pinned/strutted nodes, glazing retainers and edge seats listed separately. No universal all-pairs volume penetration claim; contact classification still needed for closed-world collision criterion.'}
Path('rf-native-receipt.json').write_text(json.dumps(artifact,indent=2))
print(artifact['status'],artifact['failed']);print('sources',[(g['source_id'],g['changed_pixels'],g['outside_pixels'])for g in gates]);print('roof budget',A['source']['parts'],'meshes:',C['state']['roofBatches']);print('stats',[(k,r['times']) for k,r in R.items()])
