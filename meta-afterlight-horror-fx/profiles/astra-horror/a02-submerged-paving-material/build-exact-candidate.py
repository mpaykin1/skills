"""Exact immutable combined R19 source rebuild, additive localized material-only route."""
from pathlib import Path as P
import hashlib,base64,gzip,subprocess,json,difflib
import argparse
a=argparse.ArgumentParser();a.add_argument('--r19',type=P,required=True);a.add_argument('--source-base',type=P,required=True);a.add_argument('--esbuild',type=P,required=True);a.add_argument('--out',type=P,required=True);q=a.parse_args()
p,base,es,out=[v.resolve() for v in (q.r19,q.source_base,q.esbuild,q.out)];out.mkdir(parents=True,exist_ok=False)
module=P(__file__).resolve().parent/'submerged-paving-material.mjs'
h=(p/'R19-Combined-entry-head.mjs').read_bytes();t=(p/'R19-Combined-entry-tail.mjs').read_bytes();oldt=t
old=(p/'R19-Combined-compact.html').read_bytes();hq=(p/'R19-Combined-hq.html').read_bytes()
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(old)=='6d6566b7005d8e5cb886a6ac1459ffbd6dc87e4cc6764b96945d81c77cbd8e0a'
assert sha(hq)=='803c8cac62dae7c049b3ff21647f30e194a4bcfde55f9434f1beb6aa49195873'
def inflate(b):return gzip.decompress(base64.b64decode(b.split(b'const packed="',1)[1].split(b'"',1)[0]))
def bundle(h,t):
 raw=b'\n'.join((h,(base/'art-kit.source.js').read_bytes(),t))
 return subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=base,input=raw,capture_output=True,check=True).stdout
assert bundle(h,t)==inflate(old)==inflate(hq),'exact R19 immutable base failed'
h+=b'\nimport {installSubmergedPavingMaterial} from '+repr(str(module)).encode()+b';\n'
ops=[]
def add(anchor,addition):
 global t
 assert t.count(anchor)==1,anchor
 t=t.replace(anchor,anchor+addition);ops.append((anchor,addition))
add(b' floor(slab,back);',b"""
 const submergedPaving=installSubmergedPavingMaterial(T,root,slab,{enabled:!new URLSearchParams(location.search).has('submerged-paving-base')});
""")
add(b' setSolInspectionOffset=sol.setInspectionOffset;',b"""
 window.submergedPavingMode=on=>{submergedPaving.mode(!!on);water.userData.invalidate();return window.submergedPavingProbe();};
 window.submergedPavingProbe=()=>({...submergedPaving.probe(),sourceReceiverExact:sol.originalMaterial(submergedPaving.mesh)===submergedPaving.material,sourceMapsSynchronized:submergedPaving.mesh.material.map===submergedPaving.material.map&&submergedPaving.mesh.material.normalMap===submergedPaving.material.normalMap&&submergedPaving.mesh.material.roughnessMap===submergedPaving.material.roughnessMap&&submergedPaving.mesh.material.metalnessMap===submergedPaving.material.metalnessMap,
 selected:state.selected,geometryDigest:surfaceDigest(),waterReceiverRenderCount:water.userData.waterState.transmissionRenders});
 if(new URLSearchParams(location.search).has('submerged-paving-proof')){
 window.submergedPavingInspectionLight=degrees=>{if(!inspect||!state.selected?.startsWith(submergedPaving.mesh.name))throw Error('inspect actual paving first');let a=degrees*Math.PI/180;il.position.set(5*Math.cos(a),7,5*Math.sin(a));draw(lastTime,0);return{light:il.position.toArray(),selected:state.selected,worldCenter:inspect.worldCenter?.toArray()??null};};
 window.submergedPavingInspectionState=()=>({selected:state.selected,worldCenter:inspect?.worldCenter?.toArray()??null,dist:inspect?.dist??null,view:inspect?{angle:inspect.angle,el:inspect.el}:null,time:lastTime,sourceProbe:submergedPaving.probe()});
 window.submergedPavingDrawInspection=()=>{if(!inspect)throw Error('no actual inspection');draw(lastTime,0);return window.submergedPavingInspectionState();};
 }
""")
add(b'transfer(baseMat,next);if(baseMat.isMeshPhysicalMaterial){baseMat.clearcoatRoughnessMap=next.clearcoatRoughnessMap;}',b"\n  if(job.key==='slab')submergedPaving.syncMaps(); // selected source shares all final exact maps, including metal/clearcoat")
inverse=t
for a,b in reversed(ops):
 assert inverse.count(a+b)==1
 inverse=inverse.replace(a+b,a)
assert inverse==oldt
raw=bundle(h,t);pack=base64.b64encode(gzip.compress(raw,9,mtime=0))
def make(b):
 a,z=b.split(b'const packed="',1);_,c=z.split(b'"',1);return a+b'const packed="'+pack+b'"'+c
compact=make(old);hi=make(hq)
for n,b in [('R19-paving-candidate-compact.html',compact),('R19-paving-candidate-hq.html',hi),('R19-paving-entry-head.mjs',h),('R19-paving-entry-tail.mjs',t)]:(out/n).write_bytes(b)
(out/'R19-paving-integration.patch').write_text(''.join(difflib.unified_diff(oldt.decode().splitlines(True),t.decode().splitlines(True),fromfile='R19-Combined-entry-tail.mjs',tofile='R19-paving-entry-tail.mjs')))
(out/'candidate-source-receipt.json').write_text(json.dumps({'scope':'actual R19 exact immutable rebuild, three insertion-only localized material hooks, source map sync and QA closure','baseBytes':len(old),'baseSHA':sha(old),'baseBundleSHA':sha(inflate(old)),'baseSourceRebuildExact':True,'reverseAllHooksExact':True,'candidateBundleSHA':sha(raw),'candidateBytes':len(compact),'candidateSHA':sha(compact),'hqSHA':sha(hi),'moduleSHA':sha(module.read_bytes()),'oldWaterShaderUntouched':True},indent=2))
print(len(compact),sha(compact),len(hi),sha(hi),sha(inflate(old)))
