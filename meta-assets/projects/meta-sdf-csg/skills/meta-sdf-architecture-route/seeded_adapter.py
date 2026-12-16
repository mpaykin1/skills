"""Seeded extension of the existing architecture adapter; one dispatcher job."""
import json, math, struct, subprocess, tempfile
from pathlib import Path
from architecture_adapter import eligible, make_architecture_adapter, sha, PINNED
VERSION='0.3.0'

def seeded_requests(project):
    selected=eligible(project)
    source={o['id']:o for o in project.get('architecture_requests',[]) if isinstance(o,dict) and 'id' in o and not any(o.get(k) for k in ('protected','existingApproved','character','physicsDriven'))}
    for o in selected:
        raw=source[o['id']]
        if 'seed' in raw:
            seed=raw['seed']
            if type(seed) is not int or not 0<=seed<=0xffffffff: raise ValueError('seed must be uint32')
            o['seed']=seed
    return selected

def make_seeded_adapter(module_dir,node_path,*,engine='native',source_hashes):
    module_dir=Path(module_dir).resolve(strict=True);node=Path(node_path).resolve(strict=True)
    if engine not in ('native','oss') or not node.is_file(): raise ValueError('invalid engine or Node')
    needed={'geometry.mjs','infinite.mjs'} if engine=='native' else {'geometry.mjs','infinite-oss.mjs','oss-layout.mjs','oss-package.json'}
    if not needed.issubset(source_hashes): raise ValueError('trusted source hashes required')
    if any(Path(n).name!=n for n in source_hashes): raise ValueError('invalid source hash path')
    fixed=make_architecture_adapter(module_dir,node)
    runner=Path(__file__).with_name('seeded-runner.mjs').resolve(strict=True)
    def adapter(project,phase,proposal):
        req=seeded_requests(project);seeded=[o for o in req if 'seed' in o];plain=[o for o in req if 'seed' not in o]
        if not seeded:return fixed(project,phase,proposal)
        if phase=='assess':return {'task':'Build fixed and seeded SDF architecture','target':'architecture/grammars','priority':70}
        if phase!='execute':raise ValueError('invalid phase')
        for n,h in source_hashes.items():
            if sha(module_dir/n)!=h:raise ValueError('architecture source mismatch: '+n)
        out=Path(tempfile.mkdtemp(prefix='seeded-architecture-',dir=Path(project['staging']).resolve(strict=True)))
        request=out/'request.json';request.write_text(json.dumps(seeded),encoding='utf8')
        proc=subprocess.run([str(node),str(runner),str(module_dir),str(request),str(out),engine],capture_output=True,text=True,encoding='utf8',timeout=180,check=True,cwd=module_dir)
        data=json.loads(proc.stdout.strip().splitlines()[-1]);artifacts=[]
        if data['objects']!=len(seeded):raise ValueError('missing seeded assets')
        for o in seeded:
            stem=o['id']+'-'+o['recipe'];meta=out/(stem+'.mesh.json');b=out/(stem+'.mesh.bin');g=out/(stem+'.glb');m=json.loads(meta.read_text(encoding='utf8'));q=m['geometry'];gen=m['generation']
            if m['objectId']!=o['id'] or m['recipe']!=o['recipe'] or gen['requestedSeed']!=o['seed'] or gen['engine']!=engine or sha(b)!=q['sha256'] or sha(g)!=m['original']['sha256'] or m['collider']['geometry']!='same-indexed-mesh':raise ValueError('seeded asset identity mismatch')
            v=q['vertexCount'];t=q['triangleCount'];raw=b.read_bytes();io=q['indices']['offset']
            if not 4<=v<=500000 or not 4<=t<=1000000 or q['normals']['offset']!=12*v or io!=24*v or len(raw)!=24*v+12*t:raise ValueError('buffer layout')
            if any(not math.isfinite(x[0]) for x in struct.iter_unpack('<f',raw[:io])) or any(x[0]>=v for x in struct.iter_unpack('<I',raw[io:])):raise ValueError('invalid vertex/index')
            if struct.unpack('<III',g.read_bytes()[:12])!=(0x46546c67,2,g.stat().st_size):raise ValueError('invalid GLB')
            artifacts.extend(map(str,[meta,b,g]))
        if plain:
            p={**project,'architecture_requests':plain};artifacts.extend(fixed(p,'execute',proposal)['artifacts'])
        return {'validated':True,'artifacts':artifacts,'validation_scope':'seeded indexed geometry, bounded diversity and fixed recipe preservation; host integration separate'}
    return adapter

def dispatch_with_seeded_architecture(dispatch,project,registry,adapters,library,run_id,module_dir,node_path,*,engine='native',source_hashes,max_jobs=8):
    registry=dict(registry);adapters=dict(adapters);key='meta-sdf-architecture'
    if key in adapters or (key in registry and registry[key]!=VERSION+':'+engine):raise ValueError('architecture owner or revision conflict')
    registry[key]=VERSION+':'+engine;adapters[key]=make_seeded_adapter(module_dir,node_path,engine=engine,source_hashes=source_hashes)
    return dispatch(project,registry,adapters,library,run_id,max_jobs=max_jobs)
