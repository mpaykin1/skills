from pathlib import Path
import json,hashlib,re,gzip
d=Path(__file__).resolve().parent; src=d.parent/'violet-status-audit/Violet3.html'; s=src.read_text()
assert hashlib.sha256(src.read_bytes()).hexdigest()=='463b58f864f293a450d69d205f16e5a36d226008bce5983ba758d8a302ee4ab0'
html=s
matches=list(re.finditer(r'globalScript\("([^"\n]+)"\);',html))
assert len(matches)==3
alphabet=''.join(chr(x) for x in range(33,127) if x not in (34,60,92))
def decode(t):
 b=n=0;v=-1;out=bytearray()
 for x in t:
  if v<0:v=alphabet.index(x);continue
  v+=alphabet.index(x)*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
  while n>7:out.append(b&255);b>>=8;n-=8
  v=-1
 if v>=0:out.append((b|v<<n)&255)
 return bytes(out)
def encode(data):
 b=n=0;out=[]
 for x in data:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend([alphabet[v%91],alphabet[v//91]])
 if n:
  out.append(alphabet[b%91]);
  if n>7 or b>90:out.append(alphabet[b//91])
 return ''.join(out)
s=gzip.decompress(decode(matches[-1].group(1))).decode()
assert s==(d.parent/'violet-status-audit/part2.js').read_text()
def edit(a,b):
 global s
 if s.count(a)!=1: raise RuntimeError(f'expected exactly one anchor {a[:100]} got {s.count(a)}')
 s=s.replace(a,b,1)
payload=(d/'window-fixtures.js').read_text().replace('__W20_DATA__',(d/'shared-head-templates.json').read_text())
edit("const VSTATIC_DEPTH=X_BAG.VSTATIC_DEPTH;","// W20 external static depth invalidated: all 47 opening fixtures changed; preserve actual source-derived aperture masks, use no old depth rows.\nconst VSTATIC_DEPTH={};")
edit("const uWindowStats={buildings:{}};",payload+"\nconst uWindowStats={buildings:{}};")
a="if(warm)part('windowLamp',id,'sheltered tapered lantern',()=>{let h=Math.min(.033,(cap-base)*.085),w=Math.min(.019,R*.10),u=a.u+(q(9)-.5)*R*.3,v=base+(cap-base)*(.21+.10*q(10)),ring=[[u-w*.46,v-h],[u+w*.46,v-h],[u+w,v-h*.1],[u+w*.72,v+h*.58],[u,v+h],[u-w*.72,v+h*.58],[u-w,v-h*.1]];prism('windowLamp',ring,backZ+.024,backZ+.039,[1,.44+.13*amber,.13])});"
b="""let fixture=null;
  if(warm){let i=Math.floor(q(9)*3),u=a.u+(q(9)-.5)*R*.08,v=base+(cap-base)*(.31+.05*q(10)),z=backZ+.065;
   let f=W20placement(T,i,F,u,v,z,Math.min(R,ringRadius(v+(cap-base)*.175),ringRadius(v-(cap-base)*.175)),cap-base),M=new T.Matrix4().fromArray(f.matrix),NM=new T.Matrix3().getNormalMatrix(M),p=f.core;
   part('windowLamp',id,'original source head flame',()=>{for(let j=0;j<p.idx.length;j+=3){let ids=Array.from(p.idx.slice(j,j+3)),P=ids.map(k=>new T.Vector3().fromArray(p.pos,k*3).applyMatrix4(M).toArray()),NN=ids.map(k=>new T.Vector3().fromArray(p.nor,k*3).applyMatrix3(NM).normalize().toArray());add('windowLamp',P,ids.map(k=>Array.from(p.tex.slice(k*2,k*2+2))),ids.map(()=>[1,.44+.13*amber,.13]),NN)}});
   fixture={i:f.i,source:f.source,scale:f.scale,center:f.center,matrix:f.matrix};
  }"""
edit(a,b)
edit("width:2*R,height:cap-base,warm,glassZ","width:2*R,height:cap-base,warm,fixture,glassZ")
edit("obj.userData.id=a.name;par.add(obj);","obj.userData.id=a.name;obj.userData.windowPart=k;if(k==='windowLamp')obj.userData.fixtureRanges=m.windowLayer.parts.filter(p=>p.k==='windowLamp').map(p=>({id:p.id,start:p.start,count:p.count}));par.add(obj);")
edit("parts.push(obj);allPick.push(obj);}}","parts.push(obj);allPick.push(obj);}W20populateFixtures(m,par,parts,allPick,a.name,m!==model);}")
edit("const lanternSpots=[[0,-1]","W20_FIXTURE_MATERIALS=lanternMats;\nconst lanternSpots=[[0,-1]")
edit("scene.add(par);WInspectionLamps.push(par);","scene.add(par);WInspectionLamps.push(par);par.userData={id:par.name,kind:'street-lantern'};let parts=[];")
edit("par.add(mesh);tri+=idx.length/3}","mesh.userData={id:par.name,kind:'street-lantern'};par.add(mesh);parts.push(mesh);allPick.push(mesh);tri+=idx.length/3}")
edit("D.models.push({id:par.name,kind:'street-lantern',triangles:tri,source:m.sourceSHA,position:par.position.toArray()});","assets.push({id:par.name,kind:'street-lantern',par,parts,triangles:tri,source:m.sourceSHA});D.models.push({id:par.name,kind:'street-lantern',triangles:tri,source:m.sourceSHA,position:par.position.toArray()});")
edit("for(let l of WInspectionLamps)l.visible=!(inspect&&WActors.some(a=>a.id===inspect.id));","for(let l of WInspectionLamps)l.visible=!inspect||l.name===inspect.id;")
edit("setLOD();peelLOD();terrainLOD();","W20cull();setLOD();peelLOD();terrainLOD();")
edit("for(const rec of layouts.filter(x=>!x.name.includes('-high'))){const l=new T.PointLight", "for(const building of buildingList)W20populateFixtures(building.model,building.par,building.parts,allPick,building.id,false);D.w20Fixtures=W20_FIXTURE_STATS;D.w20DepthStatus=()=>({oldRowsUsed:VSTEP.all().filter(r=>r.staticDepth).length,activeApertures:VSTEP.all().length,scope:'external static depth HOLD, actual aperture masks regenerated'});D.w20SourceBytes=()=>W20_TEMPLATE_DATA.map((m,i)=>({id:m.id,primitives:[0,1,2,3].map(mat=>{let p=W20restore(i,mat);return {mat,position:Array.from(new Uint8Array(p.pos.buffer,p.pos.byteOffset,p.pos.byteLength)),normal:Array.from(new Uint8Array(p.nor.buffer,p.nor.byteOffset,p.nor.byteLength)),uv:Array.from(new Uint8Array(p.tex.buffer,p.tex.byteOffset,p.tex.byteLength)),index:Array.from(new Uint8Array(p.idx.buffer,p.idx.byteOffset,p.idx.byteLength)),low:Array.from(new Uint8Array(p.lod.buffer,p.lod.byteOffset,p.lod.byteLength))}})}));\nfor(const rec of layouts.filter(x=>!x.name.includes('-high'))){const l=new T.PointLight")
edit("const mesh=new T.Mesh(g,lanternMats[p.material]);","W20_FULL_BUFFERS.set(m.name+':'+p.material,{g,source:m.sourceSHA});const mesh=new T.Mesh(g,lanternMats[p.material]);")
edit("function select(x,y){if(inspect){","function select(x,y){if(W20_NESTED)return W20CloseFixture();if((!inspect||assets.find(a=>a.id===inspect.id)?.kind==='house')&&W20TryFixture(x,y))return true;if(inspect){")
edit("if(a.kind==='hero'||a.kind==='titan'){let fov=", "if(a.kind==='hero'||a.kind==='titan'||a.kind==='street-lantern'){let fov=")
edit("D.findTap=id=>","D.w20FindFixtureTap=(id,j)=>{let a=assets.find(o=>o.id===id),r=a?.model?.windowLayer?.records.find(r=>r.id===j&&r.fixture);if(!r)return null;let c=new T.Vector3(...r.fixture.center);a.par.updateMatrixWorld(true);a.par.localToWorld(c);let p=c.project(cam),x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;for(let u of [0,-2,2,-4,4,-8,8])for(let v of [0,-2,2,-4,4,-8,8]){let h=W20RayFixture(x+u,y+v);if(h?.house===id&&h.record.id===j)return {x:x+u,y:y+v,house:id,id:j};}return null};D.w20FixtureCamera=(id,j,scale=1)=>{let a=assets.find(o=>o.id===id),r=a?.model?.windowLayer?.records.find(r=>r.id===j&&r.fixture);if(!r)return null;a.par.updateMatrixWorld(true);let c=a.par.localToWorld(new T.Vector3(...r.fixture.center)),n=new T.Vector3(...r.normal).applyAxisAngle(new T.Vector3(0,1,0),a.par.rotation.y);vManualCamera={eye:c.clone().addScaledVector(n,.6*a.par.scale.x*scale).toArray(),target:c.toArray()};draw(phase);return {center:c.toArray(),normal:n.toArray(),source:r.fixture.source};};D.findTap=id=>")
out=d/'Violet4-Source-Lanterns.html';(d/'part2-w20.js').write_text(s)
out.write_text(html[:matches[-1].start(1)]+encode(gzip.compress(s.encode(),compresslevel=9,mtime=0))+html[matches[-1].end(1):])
print(out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
