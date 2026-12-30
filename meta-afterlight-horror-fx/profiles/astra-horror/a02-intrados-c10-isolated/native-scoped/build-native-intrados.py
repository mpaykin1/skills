"""Build a true production-layout A/B without modifying exact donor. OFF all old batches unchanged; ON replays ONLY real affected triangle payloads; same object ids/order/materials. Temporary proof only."""
from pathlib import Path as P
import gzip,base64,hashlib,subprocess,json
p=P(__file__).resolve().parent;q=p.parent/'a02-r18-water-r2-kiosk-k4-microprofile';out=P('/tmp/a02-c10-native');out.mkdir(parents=True,exist_ok=True)
h=(q/'entry-head.mjs').read_text();t=(q/'entry-tail.mjs').read_text()
h+="\nimport {installIntradosDepthSource} from '../a02-astra-arcade-c10/intrados-depth-source.mjs';\n"
helper="""
const intradosAlt=new Map();
function alternateIntradosGeometry(raw,transform) {
 const out=[],spans=[];let end=0;
 for(const item of raw){const src=item.o,source=intradosAlt.get(src)?.on??src.geometry;let g=source.clone().applyMatrix4(transform(src)),n=(g.index?.count??g.attributes.position.count)/3;
  spans.push({owner:item.owner,start:end,end:end+n});end+=n;out.push(g);}
 const g=mergeGeometries(out,false);for(let a of out)a.dispose();if(!g)throw Error('Intrados old group shape changed');g.computeBoundingBox();g.computeBoundingSphere();return {on:g,spansOn:spans};
}
function stageIntrados(o,raw,transform,spans=null){if(!raw.some(v=>intradosAlt.has(v.o)))return;const next=alternateIntradosGeometry(raw,transform);intradosAlt.set(o,{off:o.geometry,on:next.on,spansOff:spans,spansOn:spans?next.spansOn:null});}
function intradosReceiverMaps(){
 for(let [o,q] of intradosAlt){const old=q.off.attributes.solContact;
  if(!old)continue;if(!q.spansOff||!q.spansOn)throw Error('unclassified SOL contact mask on mutable C10 group');
  const enabledOwners=new Map();for(let s of q.spansOff){let flag=null;for(let i=s.start*3;i<s.end*3;i++){const v=old.getX(q.off.index?q.off.index.getX(i):i);if(flag===null)flag=v;else if(v!==flag)throw Error('C10 SOL non-owner mask cannot be transferred');}enabledOwners.set(s.owner,flag??0);}
  const data=new Uint8Array(q.on.attributes.position.count);
  for(const s of q.spansOn)for(let i=s.start*3;i<s.end*3;i++)data[q.on.index?q.on.index.getX(i):i]=enabledOwners.get(s.owner);
  q.on.setAttribute('solContact',new T.BufferAttribute(data,1));
 }
}
"""
i=t.index('function mergeStaticRoot(');t=t[:i]+helper+t[i:]
a="const o=new T.Mesh(g,arr[0].material);o.name=group.name+' / static region batch';"
b="const o=new T.Mesh(g,arr[0].material);stageIntrados(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));o.name=group.name+' / static region batch';"
assert t.count(a)==1;t=t.replace(a,b)
a="let m=new T.Mesh(g,arr[0].o.material);m.name='distant city projected batch';"
b="let m=new T.Mesh(g,arr[0].o.material);stageIntrados(m,arr,x=>x.matrixWorld,spans);m.name='distant city projected batch';"
assert t.count(a)==1;t=t.replace(a,b)
a="const masonryLayers=installArcadeMasonryLayers(T,root);state.masonryLayer="
b="""const masonryLayers=installArcadeMasonryLayers(T,root);
 const intrados=installIntradosDepthSource(T,root,{enabled:false});for(const q of intrados.chosen){const normalized=!q.src.index&&q.dst.index?q.dst.toNonIndexed():q.dst;intradosAlt.set(q.o,{off:q.src,on:normalized,spansOff:null,spansOn:null});}
 state.masonryLayer="""
assert t.count(a)==1;t=t.replace(a,b)
a=" sol.set(!new URLSearchParams(location.search).has('sol-base'));\n reflectionSources.prepare();"
b=""" sol.set(!new URLSearchParams(location.search).has('sol-base'));
 intradosReceiverMaps();let intradosOn=false;
 window.intradosMode=on=>{intradosOn=!!on;for(const [o,q] of intradosAlt){o.geometry=intradosOn?q.on:q.off;if(q.spansOff)cityBatchMeta.set(o,intradosOn?q.spansOn:q.spansOff);}reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return intradosOn;};
 window.intradosProbe=()=>({enabled:intradosOn,selected:intrados.chosen.length,source:intrados.probe().cutRecords.map(r=>({owner:r.owner,ordinal:r.ordinal,main:r.main,centreZ:r.centreZ,widthM:r.widthM,depthM:r.depthM})),batches:Array.from(intradosAlt).filter(([o,q])=>!!q.spansOff).map(([o,q])=>({name:o.name,actualTriangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3,offTriangles:(q.off.index?.count??q.off.attributes.position.count)/3,onTriangles:(q.on.index?.count??q.on.attributes.position.count)/3,visible:o.visible,currentCorrect:o.geometry===(intradosOn?q.on:q.off),spans:(intradosOn?q.spansOn:q.spansOff).length})),sourceMaterials:state.legacyMaterials.sets});
 window.intradosMacroTarget=()=>{const q=intrados.chosen.find(a=>a.r.owner==='open stone arcade bay 2'&&a.r.ordinal===8);const m=q.r.moved.slice().sort((a,b)=>b.distance-a.distance)[0],l=new T.Vector3(...m.next),p=l.clone().applyMatrix4(q.o.matrixWorld),v=new T.Vector3(l.x,l.y-q.r.spring,0).normalize().transformDirection(q.o.matrixWorld),axis=new T.Vector3(0,0,1).transformDirection(q.o.matrixWorld),eye=p.clone().addScaledVector(v,-.77).addScaledVector(axis,.18),d=p.clone().sub(eye);return {p:p.toArray(),camera:[1.15,eye.toArray(),[Math.atan2(d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]],owner:q.r.owner,ordinal:q.r.ordinal,actualDepthM:m.distance};};
 if(!new URLSearchParams(location.search).has('intrados-base'))window.intradosMode(true);
 reflectionSources.prepare();"""
assert t.count(a)==1;t=t.replace(a,b)
raw='\n'.join((h,(q/'art-kit.source.js').read_text(),t)).encode()
es=q.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild';bundle=subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=q,input=raw,capture_output=True,check=True).stdout
packed=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode()
for k in ['compact']:
 orig=q/f'Drowned-City-Surface-Forge-{k}.html';before,r=orig.read_text().split('const packed="',1);_,after=r.split('"',1)
 data=(before+'const packed="'+packed+'"'+after).encode();f=out/f'C10-{k}.html';f.write_bytes(data);print(f,len(data),hashlib.sha256(data).hexdigest())
(out/'exact-injected-entry-tail.mjs').write_text(t)
