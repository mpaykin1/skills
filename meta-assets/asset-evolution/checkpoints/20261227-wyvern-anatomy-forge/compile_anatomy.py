"""Compile semantic source ring maps from original pinned Tailfin capture and Atlas mesh mapping.
Only source-authentic swept teeth and hind foot talons. No mesh invented, no retopology.
"""
from pathlib import Path
import numpy as np, json, ast, math, zlib, base64, hashlib
root=Path(__file__).resolve().parent
w9=root.parent/'w9'; w10=root.parent/'w10'
form=ast.parse((w9/'upstream/studio/wyvern/form.py').read_text())
sec=next(ast.literal_eval(x.value) for x in form.body if isinstance(x,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SECTIONS' for t in x.targets))
def sat(x): return max(0.,min(1.,x))
def smooth(a,b,v):u=sat((v-a)/(b-a));return u*u*(3-2*u)
def transform(p,profile):
    x,y,z=p;armor,tail,span,neck=profile
    torso=math.exp(-((y/4.)**2))*math.exp(-((x/3.2)**2));wing=smooth(2.,15.,abs(x))
    return [1.5*x*(1+armor*torso+span*wing),1.5*z*(1+armor*torso),-1.5*(y+tail*min(y+3,0)+neck*max(y-3,0))]
def spline(keys,t):
    i=next((j for j in range(len(keys)-2) if keys[j+1][0]>=t),len(keys)-2)
    a,b,c,d=keys[max(i-1,0)],keys[i],keys[i+1],keys[min(len(keys)-1,i+2)]
    s=c[0]-b[0];u=sat((t-b[0])/s);v=1-u
    return [q*(1+2*u)*v*v+r*(1+2*v)*u*u+(r-p)*s/(c[0]-a[0])*u*v*v-(w-q)*s/(d[0]-b[0])*v*u*u for p,q,r,w in zip(a[1:],b[1:],c[1:],d[1:])]
def sha(x):return hashlib.sha256(x).hexdigest()
out=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
    low=name.lower(); j=json.loads((w9/'capture-paths'/f'{low}.json').read_text()); profile=j['profile']
    mapping=np.fromfile(w9/'capture'/f'{name}.map.u16',dtype='<u2').astype(np.int64)
    source=np.fromfile(w9/'capture-paths'/f'{low}.source.f32',dtype='<f4').reshape(-1,3)
    target=np.fromfile(w9/'target'/f'{name}-POSITION.bin',dtype='<f4').reshape(-1,3)
    assert len(mapping)==len(target) and mapping.max()<len(source) and len(source)==j['sourceVertices']
    err=float(np.linalg.norm(source[mapping]-target,axis=1).max());assert err<.0003
    gltf=json.loads((w10/'hydrated'/f'{name}-Animated-Atlas.gltf').read_text())
    hm=next(x for x in gltf['meshes'] if x['name']=='Horn')['primitives'][0]
    assert gltf['accessors'][hm['attributes']['POSITION']]['count']==len(mapping)
    rec=[]; labels=np.full(len(source),-1,dtype=np.int32);row=np.zeros(len(source),dtype=np.uint8)
    for x in j['records']:
        role=None;bone=x.get('bones')
        if x.get('kind')=='sweep' and isinstance(bone,str):
            if (x['m'],x['n'])==(11,11) and bone in ['Skull','Mandible']:role='tooth'
            if (x['m'],x['n'])==(16,12) and (bone.startswith('Claws') or bone.startswith('Digit')):role='claw'
        if role:
            k=len(rec);a=x['start'];n=x['n'];m=x['m'];end=a+(m+1)*n
            assert np.all(labels[a:end]==-1)
            labels[a:end]=k;row[a:end]=np.arange(m+1,dtype=np.uint8).repeat(n)
            # Preserve original swept centre, root-to-tip profile, actual bone names.
            rec.append({'role':role,'bone':bone,'rings':[[round(v,7) for v in transform(q[0],profile)] for q in x['rings']],'m':m,'n':n,'root':x['root'],'tip':x['tip']})
    sel=np.flatnonzero(labels[mapping]>=0)
    assert len(sel)>0
    records=np.empty(len(sel),dtype=[('index','<u2'),('record','u1'),('ring','u1')])
    records['index']=sel;records['record']=labels[mapping[sel]];records['ring']=row[mapping[sel]]
    counts={r:sum(t['role']==r for t in rec) for r in ['tooth','claw']}
    assert counts['tooth']==72 and counts['claw']=={'Ironback':8,'Needlewing':8,'Crownback':10,'Reedclaw':6}[name]
    # Plane centres sampled from pinned form.trunk/core section table. Exclude rudder (-12.41→tip).
    centers=[]
    for i in range(257):
        y=-12.15+8.35*i/256
        z,w,h,d,x=spline(sec,y)
        pt=transform([x,y,z],profile)
        centers.append([round(v,7) for v in pt])
    centers.sort(key=lambda p:p[2])
    spec={'schema':'META-Anatomy-1','name':name,'source':{'url':'https://github.com/felixpy/tailfin','commit':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','license':'MIT'},'hornCount':len(mapping),'originalHornPositionSha':sha(target.tobytes()),'mappingProofMaxError':err,'profile':profile,'records':rec,'entriesB64':base64.b64encode(records.tobytes()).decode(),'entriesCount':len(records),'tailCenters':centers,'counts':counts,'hindForwardDigits':{'Ironback':3,'Needlewing':3,'Crownback':4,'Reedclaw':2}[name]}
    data=json.dumps(spec,separators=(',',':'),ensure_ascii=False).encode()
    (root/f'{name}.recipe.json').write_bytes(data)
    (root/f'{name}.recipe.deflate.b64').write_text(base64.b64encode(zlib.compress(data,9)).decode())
    out.append({'name':name,'teeth':counts['tooth'],'claws':counts['claw'],'forwardDigitsEach':spec['hindForwardDigits'],'originalHornVertices':len(mapping),'mappedAffectedVertices':len(sel),'sourceMapMaxEuclideanError':err,'recipeBytes':len(data),'compressedBytes':len(zlib.compress(data,9)),'sha256':sha(data)})
(root/'compile-proof.json').write_text(json.dumps(out,indent=2))
print(out)
