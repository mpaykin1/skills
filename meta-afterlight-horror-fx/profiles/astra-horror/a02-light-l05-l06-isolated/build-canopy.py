from pathlib import Path
import argparse,hashlib,subprocess,gzip,base64,difflib,json
ap=argparse.ArgumentParser();ap.add_argument('--base',type=Path,required=True);ap.add_argument('--esbuild',type=Path,required=True);ap.add_argument('--output',type=Path,default=Path(__file__).resolve().parent);args=ap.parse_args()
base=args.base.resolve();out=args.output.resolve();out.mkdir(exist_ok=True);mine=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest()
pins={'entry-head.mjs':'0594f8b4689a066ab40e5525a98e70b10e5bb97e47d1c2c5113f4e6a29f5c9d8','entry-tail.mjs':'8cafd4d5129099481fba8fa18c665c0d1e26d718847511033ebf00e290f96262','SOL-A02-Water-compact.html':'b699331a426625e8ab2f3220853929bda6c31e8b0535760899923dadba161d38','SOL-A02-Water-hq.html':'717e544a2d1fa51988323ea4d4bf33812ec5a83847af5fd7b7287825fae9db60'}
for k,v in pins.items():assert sha((base/k).read_bytes())==v,'wrong exact source '+k
head0=(base/'entry-head.mjs').read_text();tail0=(base/'entry-tail.mjs').read_text();head=head0+"\nimport {installCanopyLocalLight} from './canopy-local-light.mjs';\nimport {CANOPY_TRANSFER} from './canopy-transfer-cache.mjs';\n"
def repl(s,a,b):assert s.count(a)==1,a;return s.replace(a,b)
tail=repl(tail0,'let setSolInspectionOffset=()=>{};','let setSolInspectionOffset=()=>{},canopyLight=null;')
tail=repl(tail,'function draw(t,dt=0){setSolInspectionOffset(inspect?.worldCenter);','function draw(t,dt=0){canopyLight?.inspection(!!inspect);setSolInspectionOffset(inspect?.worldCenter);')
anchor="let roofBatches=null;const roofFabric=installRoofFabric(T,root,{legacy,addProp,enabled:!new URLSearchParams(location.search).has('roof-base')});state.roofFabric=roofFabric.probe();window.roofFabricProbe=()=>roofFabric.probe();"
tail=repl(tail,anchor,anchor+'''
 // Independent RF local-light candidate. Default OFF preserves the exact prior scene.
 // No old source geometry, lights, maps or water code changed. Existing fog/batching follow.
 root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 canopyLight=installCanopyLocalLight(T,roofFabric.parts,{cool,sun,cache:CANOPY_TRANSFER,enabled:new URLSearchParams(location.search).has('canopy-light')});state.canopyLight=canopyLight.probe();
 window.canopyLightProbe=()=>canopyLight.probe();
 if(new URLSearchParams(location.search).has('canopy-light-proof')){
  window.canopyLightMode=(l05,l06)=>{const p=canopyLight.set(!!l05,!!l06);water?.userData?.invalidate();return p};
  window.canopyLightDirectionalSource=(name,on)=>{if(name==='cool')cool.visible=!!on;else if(name==='sun')sun.visible=!!on;else throw Error('unknown actual directional source');water?.userData?.invalidate();return{name,on,actual:[cool.visible,sun.visible]}};
 }
''')
marker=' window.semanticAssetView=()=>'
assert tail.count(marker)==1
qa="""
 if(new URLSearchParams(location.search).has('canopy-light-proof'))window.canopyLightCoverage=()=>{frozen=true;exitInspect();look();const idScene=new T.Scene();idScene.background=new T.Color(0);const black=new T.MeshBasicMaterial({color:0,toneMapped:false,side:T.FrontSide}),white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.FrontSide});let receivers=0,occluders=0;root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||!visibleTree(o)||o.material?.transparent||Array.isArray(o.material)&&o.material.some(m=>m.transparent)||o.material?.name?.startsWith('localized old room glow'))return;const hit=!!o.geometry?.attributes?.canopyTransfer&&o.material?.name?.startsWith('RF ');const q=o.clone(false);q.material=hit?white:black;q.matrix.copy(o.matrixWorld);q.matrixAutoUpdate=false;q.castShadow=false;q.receiveShadow=false;idScene.add(q);if(hit)receivers++;else occluders++;});renderer.render(idScene,camera);black.dispose();white.dispose();return{receivers,occluders,scope:'actual visible RF receiver coverage with original opaque depth; transparent glass not represented as opaque blocker'};};
"""
tail=tail.replace(marker,qa+marker)
patch=''.join(difflib.unified_diff(head0.splitlines(True),head.splitlines(True),fromfile='a/entry-head.mjs',tofile='b/entry-head.mjs'))+''.join(difflib.unified_diff(tail0.splitlines(True),tail.splitlines(True),fromfile='a/entry-tail.mjs',tofile='b/entry-tail.mjs'))
(out/'CANOPY-LOCAL-LIGHT.patch').write_text(patch)
# Resolve only the two new source modules from this isolated directory; prior exact imports still use original cwd.
for name in ['canopy-local-light.mjs','canopy-transfer-cache.mjs']:
 head=head.replace("'./"+name+"'",repr(str(mine/name)))
entry='\n'.join([head,(base/'art-kit.source.js').read_text(),tail])
bundle=subprocess.run([str(args.esbuild.resolve()),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=base,input=entry.encode(),capture_output=True,check=True).stdout
packed=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode();records=[]
for mode in ['compact','hq']:
 original=(base/f'SOL-A02-Water-{mode}.html').read_text();a,rest=original.split('const packed="',1);_,b=rest.split('"',1);data=(a+'const packed="'+packed+'"'+b).encode();f=out/f'A02-Canopy-Local-Light-{mode}.html';f.write_bytes(data);records.append({'mode':mode,'bytes':len(data),'sha256':sha(data),'baseBytes':len(original.encode()),'baseSHA':pins[f'SOL-A02-Water-{mode}.html']});print(records[-1])
(out/'candidate-manifest.json').write_text(json.dumps({'status':'CPU_SOURCE_CANDIDATE_NATIVE_HOLD','base':pins,'sourcePatchSHA':sha(patch.encode()),'modules':{name:sha((mine/name).read_bytes()) for name in ['canopy-local-light.mjs','canopy-transfer-cache.mjs']},'builds':records},indent=2))
