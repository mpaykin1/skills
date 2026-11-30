"""Dawn GLB delivery: real CLI tools, conservative exact core-glTF guard.
No quantization, compression, resampling or edits to non-GLB assets.
"""
import argparse, copy, hashlib, json, pathlib, shutil, struct, subprocess, tempfile
from collections import Counter
from dawn_validate import validate, no_new_warnings, compact

LIMIT = 128 * 1024 * 1024

def need(ok, msg):
    if not ok: raise ValueError(msg)

def sha(b): return hashlib.sha256(b).hexdigest()

def read_glb(path):
    need(path.is_file() and path.stat().st_size <= LIMIT, 'GLB size limit')
    raw = path.read_bytes()
    need(len(raw) >= 20 and struct.unpack_from('<4sII', raw) == (b'glTF', 2, len(raw)), 'GLB header')
    pos=12; chunks={}
    while pos < len(raw):
        need(pos+8<=len(raw), 'chunk header')
        n,k=struct.unpack_from('<I4s',raw,pos); pos+=8
        need(n%4==0 and pos+n<=len(raw) and k not in chunks,'chunk bounds')
        chunks[k]=raw[pos:pos+n];pos+=n
    need(list(chunks) in ([b'JSON',b'BIN\0'],[b'JSON']), 'unsupported GLB chunks')
    j=json.loads(chunks[b'JSON']);b=chunks.get(b'BIN\0',b'')
    need(j.get('asset',{}).get('version')=='2.0' and not j.get('extensionsUsed') and not j.get('extensionsRequired'), 'only uncompressed core glTF supported')
    need(len(j.get('buffers',[]))==1 and 'uri' not in j['buffers'][0] and 0<=len(b)-j['buffers'][0]['byteLength']<=3,'external/malformed buffer')
    def no_ext(o):
        if isinstance(o,dict):
            need('extensions' not in o,'unsupported extension')
            for v in o.values():no_ext(v)
        elif isinstance(o,list):
            for v in o:no_ext(v)
    no_ext(j)
    return j,b,raw


def signature(path):
    j,b,_=read_glb(path); j=copy.deepcopy(j)
    access=j.pop('accessors',[]); views=j.pop('bufferViews',[]);j.pop('buffers');j.pop('extensionsUsed',None);j.pop('extensionsRequired',None)
    j['asset'].pop('generator',None)
    sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}; widths={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
    cache={}; cost=0
    def view(i):
        v=views[i];start=v.get('byteOffset',0);n=v['byteLength'];need(v['buffer']==0 and 0<=start<=start+n<=len(b),'view bounds');return v,start,n
    def acc(i):
        nonlocal cost
        if i in cache:return cache[i]
        a=access[i];need('sparse' not in a and 'bufferView' in a,'sparse/implicit accessor unsupported')
        v,start,n=view(a['bufferView']);ct=a['componentType'];typ=a['type'];count=a['count'];sz=sizes[ct]*widths[typ];need(not typ.startswith('MAT') or ct==5126,'padded matrix unsupported')
        off=a.get('byteOffset',0);stride=v.get('byteStride',sz);need(0<count<=4_000_000 and stride>=sz and 0<=off and off+(count-1)*stride+sz<=n,'accessor bounds')
        cost+=count*sz;need(cost<=LIMIT,'decoded data budget')
        data=b[start+off:start+off+count*sz] if stride==sz else b''.join(b[start+off+k*stride:start+off+k*stride+sz] for k in range(count))
        desc={k:v for k,v in a.items() if k not in ('bufferView','byteOffset','min','max','name')};desc.setdefault('normalized',False)
        cache[i]=(desc,data,sz);return cache[i]
    def digest(i):
        d,data,_=acc(i);return [d,sha(data)]
    for im in j.get('images',[]):
        need('uri' not in im and 'bufferView' in im,'external image unsupported');_,start,n=view(im.pop('bufferView'));im['contentSHA256']=sha(b[start:start+n])
    # Compare exact animated channel payloads (including timestamps and interpolation) and skin binds.
    for skin in j.get('skins',[]):
        if 'inverseBindMatrices' in skin:skin['inverseBindMatrices']=digest(skin['inverseBindMatrices'])
    for clip in j.get('animations',[]):
        for s in clip['samplers']:
            s['input']=digest(s['input']);s['output']=digest(s['output']);s.setdefault('interpolation','LINEAR')
    # Indexed triangle order can change safely for opaque meshes; preserve winding, all vertex attributes and morphs.
    # Transparent or other primitive modes must preserve exact order of rendered vertices.
    for mesh in j.get('meshes',[]):
        for p in mesh['primitives']:
            attrs=p.pop('attributes');targets=p.pop('targets',[]);need('POSITION' in attrs,'POSITION required')
            fields=[(k,acc(i)) for k,i in sorted(attrs.items())]
            for ti,t in enumerate(targets):fields.extend((f'morph/{ti}/{k}',acc(i)) for k,i in sorted(t.items()))
            vc=acc(attrs['POSITION'])[0]['count'];need(all(d['count']==vc for _,(d,_,_) in fields),'attribute count')
            need(vc<=1_000_000,'vertex budget')
            descriptors=[]
            for key,(d,_,_) in fields:descriptors.append([key,{k:v for k,v in d.items() if k!='count'}])
            # Vertex multiset protects also unused vertices, while corner records protect connectivity and UVs.
            vs=[hashlib.sha256(b''.join(data[k*sz:(k+1)*sz] for _,(_,data,sz) in fields)).digest() for k in range(vc)]
            if 'indices' in p:
                d,data,sz=acc(p.pop('indices'));fmt={5121:'B',5123:'H',5125:'I'}.get(d['componentType']);need(fmt and d['type']=='SCALAR' and not d['normalized'],'index type');indices=[x[0] for x in struct.iter_unpack('<'+fmt,data)]
            else:indices=list(range(vc))
            need(all(0<=x<vc for x in indices),'index bounds')
            mode=p.setdefault('mode',4);mat=j.get('materials',[])[p['material']] if 'material' in p else {};opaque=mat.get('alphaMode','OPAQUE')=='OPAQUE'
            if mode==4 and opaque:
                need(len(indices)%3==0,'triangle count');tri=[]
                for k in range(0,len(indices),3):
                    a,c,d=(vs[i] for i in indices[k:k+3]);tri.append(min(a+c+d,c+d+a,d+a+c))
                draw=sha(b''.join(sorted(tri)))
            else:draw=sha(b''.join(vs[i] for i in indices))
            p['exactGeometry']={'layout':descriptors,'vertexMultiset':sha(b''.join(sorted(vs))),'draw':draw,'drawCount':len(indices),'targetCount':len(targets)}
    # Remaining JSON (scene graph, transforms, material/texture bindings, extras, etc.) is intentionally strict.
    return sha(json.dumps(j,sort_keys=True,separators=(',',':'),allow_nan=False).encode())


def command(bin,args):
    exe=shutil.which(bin)
    if not exe:raise FileNotFoundError(bin)
    r=subprocess.run([exe,*args],capture_output=True,text=True,timeout=120,check=False)
    if r.returncode:raise RuntimeError((r.stderr or r.stdout)[-1000:])
    return r.stdout.strip()


def optimize(src,dst,gltf,pack,validator_package=None,node=None,strict=False):
    src=src.resolve();dst=dst.resolve();need(src.is_dir() and not dst.exists() and not dst.is_relative_to(src),'new output directory required')
    mp=src/'manifest.json';manifest=json.loads(mp.read_text());need(manifest.get('version')==1 and manifest.get('mesh')=='model.glb' and manifest.get('clips'),'Dawn pack required')
    need('delivery' not in manifest,'optimize original pack, not a derivative')
    files=[p for p in src.rglob('*')];need(not any(p.is_symlink() for p in files),'no symlinks');need(sum(p.stat().st_size for p in files if p.is_file())<=512*1024*1024,'pack size limit')
    model=src/'model.glb';original=model.read_bytes();baseline=signature(model);statuses=[]
    source_validation=validate(model,validator_package,node,strict)
    with tempfile.TemporaryDirectory(dir=dst.parent) as tmp:
        temp=pathlib.Path(tmp);chosen=model
        for name,tool,flags in [('dedup',gltf,['dedup']),('prune',gltf,['prune']),('meshoptimizer',pack,[])]:
            candidate=temp/(name+'.glb')
            try:
                if name=='meshoptimizer':command(tool,['-i',str(chosen),'-o',str(candidate),'-kn','-km','-ke','-noq'])
                else:command(tool,[*flags,str(chosen),str(candidate)])
                if signature(candidate)!=baseline:raise ValueError('protected scene/animation/geometry differs')
                checked=validate(candidate,validator_package,node,strict);no_new_warnings(source_validation,checked)
                if candidate.stat().st_size>=chosen.stat().st_size:statuses.append({'stage':name,'status':'not-smaller'});continue
                chosen=candidate;statuses.append({'stage':name,'status':'accepted-exact-core'})
            except (ValueError,KeyError,IndexError,OSError,RuntimeError,subprocess.SubprocessError) as e:statuses.append({'stage':name,'status':'kept-previous','reason':str(e)[:250]})
        data=chosen.read_bytes();need(signature(chosen)==baseline,'final signature mismatch')
        final_validation=validate(chosen,validator_package,node,strict);no_new_warnings(source_validation,final_validation)
        need(final_validation['sha256']==sha(data),'final bytes mismatch')
        staging=temp/'package';shutil.copytree(src,staging);(staging/'model.glb').write_bytes(data)
        manifest['gltfValidation']=compact(final_validation)
        manifest['delivery']={'schema':'dawn-glb-delivery-v2','khronosSource':compact(source_validation),'khronosFinal':compact(final_validation),'sourceGLBSha256':sha(original),'glbSha256':sha(data),'exactCoreSignature':baseline,'originalBytes':len(original),'deliveredBytes':len(data),'stages':statuses,'visualApproval':False}
        (staging/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')),encoding='utf8')
        staging.rename(dst)
    return manifest['delivery']

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);p.add_argument('--gltf-transform',default='gltf-transform');p.add_argument('--gltfpack',default='gltfpack');p.add_argument('--validator-package');p.add_argument('--node');p.add_argument('--strict',action='store_true');a=p.parse_args();print(json.dumps(optimize(a.source,a.output,a.gltf_transform,a.gltfpack,a.validator_package,a.node,a.strict),ensure_ascii=False))
