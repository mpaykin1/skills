"""Build a first-frame diagnosis copy from pinned #453 R19. Requires matching npm ci, never modifies the runtime tree."""
import argparse, pathlib, json, hashlib, subprocess, gzip, base64
P=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument("runtime",type=pathlib.Path);ap.add_argument("out",type=pathlib.Path);ap.add_argument("--esbuild",type=pathlib.Path)
ap.add_argument("--detail", action="store_true");a=ap.parse_args();rt=a.runtime.resolve();dest=a.out.resolve()
if dest.exists() or dest.is_relative_to(rt): raise SystemExit("new separate output directory required")
sha=lambda b:hashlib.sha256(b).hexdigest();pins=json.loads((rt/"runtime-source-pins.json").read_text())
for name,dig in pins["sourceSHA256"].items():
 if sha((rt/name).read_bytes())!=dig:raise SystemExit("unexpected R19 source "+name)
es=(a.esbuild or rt/"node_modules/esbuild/bin/esbuild").resolve()
if subprocess.check_output([es,"--version"]).decode().strip()!="0.25.12" or json.loads((rt/"node_modules/three/package.json").read_text())["version"]!="0.160.0":raise SystemExit("version mismatch")
head=(rt/"entry-head.mjs").read_bytes()+b"\n"+(rt/"art-kit.source.js").read_bytes()+b"\n"
tail=(rt/"entry-tail.mjs").read_bytes();wrap=json.loads((rt/"wrapper-source.json").read_text())["compact"]
def bundle(x):return subprocess.run([es,"--bundle","--minify","--format=iife","--loader=js","--sourcefile=entry.mjs"],cwd=rt,input=head+x,capture_output=True,check=True).stdout
def pack(b):return wrap["prefix"].encode()+b'const packed="'+base64.b64encode(gzip.compress(b,compresslevel=9,mtime=0))+b'"'+wrap["suffix"].encode()
pristine=bundle(tail);source_html=pack(pristine)
if sha(pristine)!=pins["expectedBundleSHA256"] or sha(source_html)!=pins["expectedArtifacts"]["compact"]["sha256"]:raise SystemExit("baseline cannot be reproduced exactly")
s=tail.decode()
changes={
'new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})':'__measure("renderer.create",()=>new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}))',
'let terrain=groundClock(T,fallenClock,actualDeck,.0015)':'let terrain=__measure("clock.seat",()=>groundClock(T,fallenClock,actualDeck,.0015))',
'terrain=groundClock(T,fallenClock,actualDeck,.0015);afterPairOverlaps':'terrain=__measure("clock.reseat",()=>groundClock(T,fallenClock,actualDeck,.0015));afterPairOverlaps',
'const terrainVerify=groundClock(T,fallenClock,actualDeck,.0015,false)':'const terrainVerify=__measure("clock.verify",()=>groundClock(T,fallenClock,actualDeck,.0015,false))',
' water.userData.initWater();state.previewReady=true;look();':' __measure("water.init",()=>water.userData.initWater());state.previewReady=true;__mark("preview.flag");look();',
'water.userData.prepareTransmission(camera);renderer.render(scene,camera);state.frames++;':'if(!__diag.framesChecked){__measure("water.firstTransmission",()=>water.userData.prepareTransmission(camera));__measure("scene.firstRenderSubmit",()=>renderer.render(scene,camera))}else{water.userData.prepareTransmission(camera);renderer.render(scene,camera)}state.frames++;__checkFrame(renderer);'
}
if a.detail:
 changes.update({
 'clockComposition.apply(CLOCK_PLACEMENT)':'__measure("clock.composition",()=>clockComposition.apply(CLOCK_PLACEMENT))',
 'function sampleRoute(){':'function __sampleRouteRaw(){',
 'function pickRoot(o){':'function sampleRoute(){return __diag.framesChecked?__sampleRouteRaw():__measure("route.sample",__sampleRouteRaw)}\nfunction pickRoot(o){',
 'state.waterOptics=water.userData.waterState;':'__wrapBeforeRender(water,"water.reflectionCallback");state.waterOptics=water.userData.waterState;'
 })
for old,new in changes.items():
 if s.count(old)!=1:raise SystemExit("anchor mismatch: "+old)
 s=s.replace(old,new,1)
b=bundle(( (P/"first-frame-probe.js").read_text()+s).encode());diagnostic=pack(b)
dest.mkdir(parents=True);(dest/"R19.html").write_bytes(source_html);(dest/"R19-Probe.html").write_bytes(diagnostic)
print(json.dumps({"baseline":sha(source_html),"diagnostic":sha(diagnostic),"bytes":len(diagnostic),"source_anchors":len(changes),"scope":"diagnostic copy only; readPixels is synchronous and not a throughput measurement"}))
