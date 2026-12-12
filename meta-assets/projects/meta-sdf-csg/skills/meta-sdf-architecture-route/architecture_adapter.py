"""Explicit host adapter for the existing cross-skill dispatcher. Asset generation only."""
import hashlib, json, math, re, struct, subprocess, tempfile
from pathlib import Path

# Exact currently verified Real ASCII v0.4.28/v0.4.29 module bytes.
PINNED = {'architecture.mjs':'f44f0473f13a3c37692c8d19a41ca638052bb9b07d9a429ce9c2540ac01263f2', 'geometry.mjs':'d24b8dd5e175a212763e01feed9a7430818818b4b572bba780a92b907eb82092','package.json':'95efdae4e512b03424fea472917807e7c31fc288711f64b670bdab30fcc9de98'}
PINNED['grammars.mjs']='00abddb0fc42ba6c866522da0625066bab7100b87fd6bf914602639f34bc0bf7'
VERSION='0.2.0'
COUNTS={'carved-sanctuary':13092,'viaduct':34452,'sun-temple':80904,'terraced-palace':73376,'cliff-city':167976,'guardian-statue':122168}
ROLE={'arch':'carved-sanctuary','gate':'carved-sanctuary','portal':'carved-sanctuary','vault':'carved-sanctuary','bridge':'viaduct','aqueduct':'viaduct','temple':'sun-temple','palace':'terraced-palace','city':'cliff-city','rock-carved':'cliff-city','statue':'guardian-statue','monument':'guardian-statue'}
ROLES={'arch','gate','portal','bridge','vault','cave','rock-carved','temple','monument','aqueduct','ruin'}
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def eligible(project):
    requests=project.get('architecture_requests',[])
    if not isinstance(requests,list) or len(requests)>64: raise ValueError('architecture request budget')
    result=[]; seen=set()
    for o in requests:
        if not isinstance(o,dict): raise ValueError('invalid object descriptor')
        if any(o.get(k) for k in ('protected','existingApproved','character','physicsDriven')): continue
        tags=o.get('tags',[])
        if not isinstance(tags,list): raise ValueError('invalid tags')
        recipe=o.get('recipe')
        if recipe is not None and recipe not in COUNTS: raise ValueError('unknown architecture recipe')
        recipe=recipe or ROLE.get(o.get('role'))
        if recipe is None: continue
        ident=o.get('id')
        if not isinstance(ident,str) or not re.fullmatch(r'[a-zA-Z0-9_-]{1,64}',ident) or ident.casefold() in seen: raise ValueError('invalid or duplicate architecture ID')
        seen.add(ident.casefold());result.append({**{k:o[k] for k in ('id','role','tags','protected','existingApproved','character','physicsDriven') if k in o},'recipe':recipe})
    if len(result)>8: raise ValueError('maximum 8 architecture objects per stage')
    return result

def make_architecture_adapter(module_dir,node_path):
    module_dir=Path(module_dir).resolve(strict=True);node=Path(node_path).resolve(strict=True)
    if not node.is_file(): raise ValueError('trusted node executable required')
    runner=Path(__file__).with_name('build-architecture.mjs').resolve(strict=True)
    def adapter(project,phase,proposal):
        requests=eligible(project)
        if phase=='assess':
            if not requests:return None
            return {'task':'Build selected SDF architectural grammars','target':'architecture/grammars','priority':70}
        if phase!='execute' or not requests: raise ValueError('invalid phase')
        for f,h in PINNED.items():
            if sha(module_dir/f)!=h: raise ValueError('architecture source mismatch: '+f)
        staging=Path(project['staging']).resolve(strict=True)
        # Generated assets only; never edit the input game or protected models.
        out=Path(tempfile.mkdtemp(prefix='architecture-',dir=staging));request=out/'request.json'
        request.write_text(json.dumps(requests,ensure_ascii=False),encoding='utf8')
        proc=subprocess.run([str(node),str(runner),str(module_dir),str(request),str(out)],capture_output=True,text=True,encoding='utf8',timeout=180,check=True,cwd=module_dir)
        data=json.loads(proc.stdout.strip().splitlines()[-1]);artifacts=[]
        for o in requests:
            stem=o['id']+'-'+o['recipe']; meta=out/(stem+'.mesh.json');m=json.loads(meta.read_text(encoding='utf8'));b=out/(stem+'.mesh.bin');g=out/(stem+'.glb');q=m['geometry']
            if m['objectId']!=o['id'] or m['recipe']!=o['recipe'] or q['triangleCount']!=COUNTS[o['recipe']] or sha(b)!=q['sha256'] or sha(g)!=m['original']['sha256']:raise ValueError('asset hash or topology mismatch')
            raw=b.read_bytes();v=q['vertexCount'];n=q['normals'];i=q['indices']
            if n['offset']!=12*v or i['offset']!=24*v or len(raw)!=24*v+12*q['triangleCount']:raise ValueError('buffer layout mismatch')
            if any(not math.isfinite(x[0]) for x in struct.iter_unpack('<f',raw[:i['offset']])) or any(x[0]>=v for x in struct.iter_unpack('<I',raw[i['offset']:])):raise ValueError('invalid vertex/index')
            head=g.read_bytes()[:12]
            if len(head)!=12 or struct.unpack('<III',head)!=(0x46546c67,2,g.stat().st_size):raise ValueError('bad GLB')
            artifacts.extend(map(str,[meta,b,g]))
        if data['objects']!=len(requests):raise ValueError('missing assets')
        return {'validated':True,'artifacts':artifacts,'validation_scope':'indexed asset integrity and pinned recipe triangle counts only; host rendering and physical integration pending'}
    return adapter

def dispatch_with_architecture(dispatch,project,registry,adapters,library,run_id,module_dir,node_path,max_jobs=8):
    """Use the existing run identity, no second fan-out; register one asset producer."""
    registry=dict(registry);adapters=dict(adapters)
    key='meta-sdf-architecture'
    if key in adapters: raise ValueError('duplicate architecture owner')
    if key in registry and registry[key]!=VERSION:raise ValueError('architecture registry revision conflict')
    registry[key]=VERSION;adapters[key]=make_architecture_adapter(module_dir,node_path)
    return dispatch(project,registry,adapters,library,run_id,max_jobs=max_jobs)
