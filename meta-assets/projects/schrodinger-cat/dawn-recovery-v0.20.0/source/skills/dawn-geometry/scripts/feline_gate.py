"""Bind reviewed feline 3D authoring to exact clip/source; measure four paw contacts in evaluated pose samples."""
import json, math, hashlib, pathlib
PAWS=('front_left','front_right','hind_left','hind_right')
def need(v,m):
    if not v:raise ValueError(m)
def bind(c,source,asset,rig,spec,fps):
    p=pathlib.Path(c['file']);raw=p.read_bytes();need(hashlib.sha256(raw).hexdigest()==c['sha256'],'feline recipe hash');r=json.loads(raw);need(r['schema']=='dawn-feline-review-v1' and r['source_sha256']==source and r['assetId']==asset and r['rig']==rig.name and r['clip']==spec and abs(r['fps']-fps)<1e-6 and r['anatomy_reviewed'] is True,'feline source/clip/review mismatch');need(not rig.get('dawn_feline_draft',False),'unapproved feline draft');need(r['root_mode'] in ('world','in_place'),'root convention');need(set(r['paw_bones'])==set(PAWS) and len(set(r['paw_bones'].values()))==4 and set(r['paw_bones'].values())<=set(rig.pose.bones.keys()),'four distinct paw markers');need(set(r['contacts'])==set(PAWS),'four explicit contact schedules');stride=float(r['stride_m']);need(math.isfinite(stride) and .02<=stride<=3,'measured stride');vel=r['root_velocity_mps'];need(len(vel)==3 and all(math.isfinite(x) for x in vel) and (r['root_mode']=='in_place' or not any(vel)),'root velocity convention');need(r['root_mode']!='in_place' or abs(vel[2])<1e-9,'vertical root motion must be authored');
    for paw,intervals in r['contacts'].items():
        last=spec['start']-1
        for a,b in intervals:need(type(a)==type(b)==int and last<a<=b<=spec['end'] and a>=spec['start'],'invalid contact interval');last=b
    if spec['name'] in ('walk','trot','gallop'):need(all(r['contacts'][k] for k in PAWS),'gait must include four stance schedules')
    return r
def check(r,samples):
    tol=.03*r['stride_m'];vel=r['root_velocity_mps'];fps=r['fps'];start=r['clip']['start'];maxdrift={}
    for paw,intervals in r['contacts'].items():
        peak=0.
        for a,b in intervals:
            origin=samples[a-start][paw]
            for f in range(a,b+1):
                v=samples[f-start][paw];drift=math.sqrt(sum((v[k]-origin[k]+vel[k]*(f-a)/fps)**2 for k in range(3)));peak=max(peak,drift)
        need(peak<=tol,'feline paw sliding: '+paw);maxdrift[paw]=peak
    return {'schema':'dawn-feline-contact-v1','maxDriftM':maxdrift,'toleranceM':tol,'rootMode':r['root_mode'],'visualApproval':False}
