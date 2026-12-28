"""Use installed Khronos glslang. Extract the ACTUAL template string bodies from target runtime, not a hand-rewritten look-alike. Minimal real ES 3 fragment harness, followed by mandatory full native Three/WebGL testing."""
import json,re,os,sys,hashlib,subprocess,tempfile
from pathlib import Path as P
p=P(__file__).resolve().parent;gl=P(os.environ.get('GLSLANG',p.parent/'rust-wasm-atlas-kernel/vulkan-debs/isolated/usr/bin/glslangValidator'))
def H(b):return hashlib.sha256(b).hexdigest()
def parts(s):
 names=[('bank',s.index('if(k===\'stone\'){/* Local lapidary')),('scrap',s.index("if(k==='iron'){m.onBeforeCompile=sh=>")),('rail',s.index('const priorHook',s.index('export function jointedRails')) if 'const priorHook'in s[s.index('export function jointedRails'):]else s.index('float oxidePatch=')-220)]
 limits=[names[1][1],s.index('if(bits&&records.length'),s.index('m.customProgramCacheKey=()=>original.customProgramCacheKey')]
 out={}
 for (name,i),end in zip(names,limits):
  section=s[i:end]
  matches=re.findall(r"\x60#include <([a-z_]+)>\n(.*?)\x60\)",section,re.S)
  if len(matches)!={'bank':3,'scrap':2,'rail':1}[name]:raise ValueError((name,len(matches),section[:100]))
  out[name]='\n'.join(m[1]for m in matches)
 return out
head='#version 300 es\nprecision highp float;\nin vec3 shorePos,scrapStock,vColor,vStd08Rest,vViewPosition;out vec4 pixel;\nvoid main(){vec4 diffuseColor=vec4(1.);float roughnessFactor=.6,metalnessFactor=.3;vec3 normal=vec3(0,1,0);\n'
foot='\npixel=vec4(diffuseColor.rgb*(roughnessFactor+metalnessFactor)+normal*.01,1.);}\n'
version=subprocess.check_output([str(gl),'--version'],text=True).splitlines()[:3];out={'compiler':version,'scope':'All six actual fragment inserts for stone, scrap and rail, in ES 300 shader harness; full native program must still run. Includes genuinely rejected negative from unmodified prior source. No network install.'}
with tempfile.TemporaryDirectory(prefix='a02-real-shader-')as name:
 temp=P(name)
 for case,source in [('negative','axis-ground-negative-reserved.mjs'),('selected','axis-ground-runtime.mjs')]:
  raw=(p/source).read_bytes();rows={}
  for tag,chunk in parts(raw.decode()).items():
   path=temp/(tag+'.frag');path.write_text(head+chunk+foot);proc=subprocess.run([str(gl),'-S','frag',str(path)],text=True,capture_output=True);rows[tag]={'sourceChunkSHA':H(chunk.encode()),'compiled':proc.returncode==0,'log':(proc.stdout+proc.stderr).replace(str(path),tag+'.frag')[:600]}
  out[case]={'runtimeSHA':H(raw),'inserts':rows}
assert [x['compiled'] for x in out['negative']['inserts'].values()]==[False,True,True],out
assert 'patch' in out['negative']['inserts']['bank']['log'] and all(x['compiled']for x in out['selected']['inserts'].values()),out
(p/'glslang-real-shader-receipt.json').write_text(json.dumps(out,indent=2));print('actual fragments: selected 3/3, original reserved-name rejected, both controls pass',flush=True)
