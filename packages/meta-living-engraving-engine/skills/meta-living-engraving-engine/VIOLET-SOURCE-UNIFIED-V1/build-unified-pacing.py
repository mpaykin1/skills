from pathlib import Path
import re,gzip,hashlib,json
import sys
code_root=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve();root=Path(sys.argv[2]).resolve();root.mkdir(parents=True,exist_ok=True)
o=src.read_text();assert hashlib.sha256(o.encode()).hexdigest()=='923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b'
alphabet=''.join(chr(i) for i in range(33,127) if i not in (34,92,60));lookup={c:i for i,c in enumerate(alphabet)}
def decode(s):
 v=-1;b=n=0;a=bytearray()
 for c in s:
  x=lookup[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
   while n>7:a.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:a.append((b|v<<n)&255)
 return bytes(a)
def encode(src):
 b=n=0;out=[]
 for x in src:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend((alphabet[v%91],alphabet[v//91]))
 if n:
  out.append(alphabet[b%91])
  if n>7 or b>90:out.append(alphabet[b//91])
 return ''.join(out)
m=list(re.finditer(r'globalScript\("([^"]*)"\);',o));assert len(m)==3
s=gzip.decompress(decode(m[-1].group(1))).decode();old=s
def edit(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a)); s=s.replace(a,b)
# Exact current generic reusable pacing and dispatch helper; preserve authored render body unchanged.
helper=(code_root/'gpu-frame-pacer.mjs').read_text().replace('export function ','function ')+(code_root/'frame-dispatch.mjs').read_text().replace('export function ','function ')
start='function draw(t){phase=t;'
edit(start,helper+'''
// Startup candidate only: one outstanding real GPU frame; fallback preserves original draw.
const VPacer=makeGpuFramePacer(renderer.getContext());
let VResizePending=false;
function VActualViewport(){let w=innerWidth||390,h=innerHeight||730;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?71:57;cam.updateProjectionMatrix();}
const VDispatch=makeVioletFrameDispatch(VPacer,t=>{if(VResizePending){VResizePending=false;VActualViewport();}VDrawActual(t)},q=>{D.ready=!!D.dataReady;D.actualPresentedPhase=q.t;});
D.actualFrameProbe=()=>VDispatch.probe();
D.awaitActualFrame=options=>VDispatch.awaitPresented(options);
canvas.addEventListener('webglcontextrestored',()=>{if(VPacer.enabled){VDispatch.contextRestored();D.ready=false;VResizePending=true;draw(phase);}});
function draw(t){return VDispatch.request(t);}
function VDrawActual(t){phase=t;''')
original_resize="function resize(){let w=innerWidth||390,h=innerHeight||730;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?71:57;cam.updateProjectionMatrix();draw(phase)}addEventListener('resize',resize);"
edit(original_resize,"function resize(){if(VPacer.enabled){VResizePending=true;draw(phase);}else{VActualViewport();draw(phase);}}addEventListener('resize',resize);")
old_tick="function tick(t){let dt=Math.min(.08,(t-last)/1000);last=t;if(playing&&!inspect)phase+=dt;if(playing&&inspect&&WActors.some(a=>a.id===inspect.id)&&!WInspectionOverride)WInspectElapsed+=dt;if(playing||frame<2)draw(phase);requestAnimationFrame(tick)}"
edit(old_tick,"function tick(t){if(VPacer.enabled){if(!VDispatch.report()){requestAnimationFrame(tick);return;}if(VDispatch.hasPending()){VDispatch.flush();last=t;requestAnimationFrame(tick);return;}}let dt=Math.min(.08,(t-last)/1000);last=t;if(playing&&!inspect)phase+=dt;if(playing&&inspect&&WActors.some(a=>a.id===inspect.id)&&!WInspectionOverride)WInspectElapsed+=dt;if(playing||frame<2)draw(phase);requestAnimationFrame(tick)}")
edit("resize();D.ready=true;requestAnimationFrame(tick)","D.dataReady=true;resize();if(!VPacer.enabled)D.ready=true;requestAnimationFrame(tick)")
# Original synchronous hidden QA controls must explicitly await the GPU presentation.
# Preserve authored functions; only expose a new readiness API and finite time guard.
edit("D.seek=t=>{playing=false;draw(t)};","D.seek=t=>{if(!Number.isFinite(t))throw Error('INVALID_QA_INPUT');playing=false;draw(t);return D.awaitActualFrame({t})};")
# Asset, shader, contact, motion and source draw recipe unchanged by exact textual equality.
orig_draw=old[old.index(start):old.index(original_resize)]
new_draw=s[s.index('function VDrawActual(t){'):s.index('function resize(){')]
assert new_draw.replace('function VDrawActual(t){','function draw(t){',1)==orig_draw
for name in ['W_SCHEDULE','W15MakeTitanSkin','W15MakeStaticArchivist','W15AttachOriginalWireSparks','WContactY','WSetSourcePose','createBuilding','W20populateFixtures','rebuildForest','terrainSurface','replayLamp']:
 assert name in s
packed=encode(gzip.compress(s.encode(),compresslevel=9,mtime=0));assert gzip.decompress(decode(packed))==s.encode()
q=m[-1];out=o[:q.start(1)]+packed+o[q.end(1):]
new=list(re.finditer(r'globalScript\("([^"]*)"\);',out));assert len(new)==3 and all(a.group(1)==b.group(1) for a,b in zip(m[:2],new[:2]))
assert o[:q.start(1)]==out[:new[-1].start(1)] and o[q.end(1):]==out[new[-1].end(1):]
assert o[o.index('const X_BAG='):o.index('globalScript(',o.index('const X_BAG='))]==out[out.index('const X_BAG='):out.index('globalScript(',out.index('const X_BAG='))]
p=root/'Violet8-SafeUnified.html';p.write_text(out)
(root/'Violet8-SafeUnified.script2.js').write_text(s)
receipt={'status':'CPU_SOURCE_ONLY_CANDIDATE','baselineSHA':hashlib.sha256(o.encode()).hexdigest(),'candidateSHA':hashlib.sha256(out.encode()).hexdigest(),'originalBytes':len(o.encode()),'candidateBytes':len(out.encode()),'unchangedThreeDracoXBag':True,'originalFullDrawRecipeExact':True,'allSceneModelsMaterialAnimationFilesRetained':True,'newModelCount':0,'sourceScheduleUnchanged':True,'newForestNotIntegrated':True,'heroBodyPriorHOLDNotIntegrated':True,'nativeProof':'PENDING_EXCLUSIVE_SLOT','physicalIphone':False}
(root/'candidate-source-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
