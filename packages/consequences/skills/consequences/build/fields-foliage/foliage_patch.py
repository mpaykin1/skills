#!/usr/bin/env python3
"""Verified game adapter; does not modify reducer, menus, protected assets, installer,
or original standalone files. Shared by Story/RO and by the skill overlay."""
from pathlib import Path
import argparse,base64,gzip,hashlib,json,re,subprocess
D=Path(__file__).resolve().parent
BASE={'Story':'1a289ae27f1d1d4ea32a662f6cea97bd3eafa70e68405ca143649323f423f2af',
      'RO':'5f29c5ce427e7b4caa4ad267a629dcd1849547a772bf6403e0325e0bc5b3a85a'}
SOURCE_KEYS=('graphics/hybrid-tree-foliage.mjs','runtime/tree-vitality.mjs','scene/sphere-v19-world.mjs')
def sha(x):return hashlib.sha256(x).hexdigest()
def read(n):return (D/n).read_text(encoding='utf-8')
def anchor(s,old,new):
 if old not in s or s.count(old)!=1:raise ValueError('unexpected anchor: '+old[:130])
 return s.replace(old,new)
def cut_line(s,marker):
 rows=s.splitlines(keepends=True); i=[i for i,x in enumerate(rows) if marker in x]
 if len(i)!=1:raise ValueError('Expected one old leaf animation: '+marker)
 return ''.join(x for k,x in enumerate(rows) if k!=i[0])
def modify_scene(s):
 if "import {createHybridFoliage}" in s:raise ValueError('Foliage is already integrated')
 if "from '../runtime/tree-vitality.mjs'" not in s:
  s="import {treeVitality,lastTreeTransition} from '../runtime/tree-vitality.mjs';\n"+s
 s="import {createHybridFoliage} from '../graphics/hybrid-tree-foliage.mjs';\n"+s
 # New trees require a stable id, optional planetary normal, preset and repeatable canopy seed.
 original="function makeTree(parent){\n const g=anchored(parent,'tree'),wood="
 factory="""export function makeTree(parent,foliage,{id='tree',direction=null,initial,seed=82,density=648,profile='birch'}={}){
 const g=direction?new T.Group():anchored(parent,'tree');
 if(direction){const n=direction.clone().normalize();g.position.copy(n).multiplyScalar(surface(n));g.quaternion.setFromUnitVectors(up,n);parent.add(g)}
 let sampleState=seed>>>0;const sample=id==='tree'?rand:()=>{sampleState=(Math.imul(1664525,sampleState)+1013904223)>>>0;return sampleState/4294967296};
 const wood="""
 s=anchor(s,original,factory)
 x=s.index('export function makeTree(');y=s.index('function makeWater(',x)
 a=s[x:y];a=a.replace('rand()','sample()') # retains V1.9 numeric samples for canonical tree
 a=anchor(a,' return {g,crown}',' foliage.register(id,{root:g,crown,seed,density,profile,initial});\n return {g,crown,id}')
 s=s[:x]+a+s[y:]
 s=anchor(s,' const world=new T.Group();scene.add(world);',' const world=new T.Group();scene.add(world);const forest=createHybridFoliage(T,{world,surface});')
 s=anchor(s,' const trees=makeTree(world),',' const trees=makeTree(world,forest,{initial:foliageInitial()}),')
 # In this shipped source the legacy scrutiny pass only swung hidden solid leaves.
 s=cut_line(s,'let scrutiny=0;const oldCrown=')
 s=cut_line(s,'scrutiny+=((clip?.key')
 s=anchor(s,' function visual(){',read('foliage-sphere.inc.js')+'\n function visual(){\n  syncTreeFoliage();')
 s=anchor(s,'adjustFraming(dt);kit.draw(scene,camera);frames++;','adjustFraming(dt);stepTreeFoliage(dt,t);kit.draw(scene,camera);frames++;')
 s=anchor(s,'visualPositions:()=>({creature:',"visualPositions:()=>({foliage:forest.stats('tree'),creature:")
 # moved above first makeTree to include module-wide lexical declarations (methods are hoisted).
 s=s.replace(" let foliageStamp=null,windValue=1;const foliageWind=[.8,.6];\n","")
 s=anchor(s,' const trees=makeTree(world,forest', ' let foliageStamp=null,windValue=1;const foliageWind=[.8,.6];\n const trees=makeTree(world,forest')
 return s
def unpack(path):
 html=path.read_bytes().decode('utf8')
 m=re.search(r'const input=atob\("([^"]+)"\)',html)
 return html,json.loads(gzip.decompress(base64.b64decode(m[1])))
def patch_file(path,out,*,exact=None,donor_path=None):
 data=path.read_bytes()
 if exact and sha(data)!=exact:raise ValueError('Baseline SHA mismatch '+str(path))
 if donor_path:
  expected=['9d541928f189d9e1494b91d4a6240dd49759b1480f19f4fb397b36a20afd176e','e8c31af075d8f09b4c06e873f77ce48ff60b5814312e0631d56d1af5359c6a99']
  files=[donor_path/'hybrid-foliage-v08-fixed(2).html',donor_path/'Живые поля и стаи(2).html']
  for f,d in zip(files,expected):
   if sha(f.read_bytes())!=d:raise ValueError('Donor SHA mismatch '+str(f))
 html,j=unpack(path)
 initial=dict(j)
 j[SOURCE_KEYS[0]]=read('hybrid-tree-foliage.mjs')
 j[SOURCE_KEYS[1]]=j.get(SOURCE_KEYS[1],read('tree-vitality.mjs'))
 j[SOURCE_KEYS[2]]=modify_scene(j[SOURCE_KEYS[2]])
 # Respect any root-owned already-wired canonical vitality byte URL; avoid duplicate DTO/state.
 vitality="make('treeVitality',code['runtime/tree-vitality.mjs']);"
 conditional='' if vitality in html else vitality+'\n'
 blob="make('hybridFoliage',code['graphics/hybrid-tree-foliage.mjs']);\n"
 begin=next(l for l in html.splitlines() if l.startswith("make('begin',"))
 if not begin.endswith(');'):raise ValueError('unexpected begin module')
 args=begin[len("make('begin',"):-2]
 begin2=conditional+blob+"make('begin',sub(sub("+args+",'../graphics/hybrid-tree-foliage.mjs','hybridFoliage'),'../runtime/tree-vitality.mjs','treeVitality'));"
 html=anchor(html,begin,begin2)
 raw=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode('utf8')
 html,count=re.subn(r'const input=atob\("[A-Za-z0-9+/=]+"\)', 'const input=atob("'+base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0)).decode()+'")',html,count=1);assert count==1
 html,count=re.subn(r'unpacked.length!==[0-9]+','unpacked.length!=='+str(len(raw)),html,count=1);assert count==1
 out.parent.mkdir(parents=True,exist_ok=True)
 out.write_bytes(html.encode('utf8'));_,after=unpack(out)
 assert j==after
 assert all(initial[k]==after[k] for k in initial if k not in SOURCE_KEYS), 'Protected modules changed'
 for key in SOURCE_KEYS:
  temp=out.parent/(key.split('/')[-1]);temp.write_text(after[key],encoding='utf8');subprocess.run(['node','--check',str(temp)],check=True)
 print(json.dumps(dict(name=out.name,bytes=out.stat().st_size,sha=sha(out.read_bytes()),hectares='no external asset',source=sha(data)),ensure_ascii=False))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);p.add_argument('--mode',choices=sorted(BASE));p.add_argument('--donors',type=Path);p.add_argument('--expected')
 a=p.parse_args();patch_file(a.input,a.output,exact=a.expected or BASE.get(a.mode),donor_path=a.donors)
