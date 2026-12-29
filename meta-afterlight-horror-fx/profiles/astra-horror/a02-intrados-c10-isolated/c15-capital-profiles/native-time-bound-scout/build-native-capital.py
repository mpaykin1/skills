"""Exact C10 production layout plus independent C15 reversible native proof; no original change."""
from pathlib import Path as P
import gzip,base64,hashlib,subprocess,json
p=P.cwd(); q=p.parent/'a02-r18-water-r2-kiosk-k4-microprofile'; out=P('/tmp/a02-c15-native');out.mkdir(exist_ok=True)
old=P('/tmp/a02-c10-native')
assert hashlib.sha256((old/'C10-compact.html').read_bytes()).hexdigest()=='9de025c0ca0661d30e3d0145897d2db46162bb17c1beda40b2cb0e3796ae9469'
h=(q/'entry-head.mjs').read_text()+"\nimport {installIntradosDepthSource} from '../a02-astra-arcade-c10/intrados-depth-source.mjs';\nimport {installCapitalProfiles} from '../a02-astra-arcade-c10/capital-profile-source.mjs';\n"
t=(old/'exact-injected-entry-tail.mjs').read_text()
helper="""
const capitalAlt=new Map();
function stageCapital(o,raw,transform,spans=null){
 if(!raw.some(v=>capitalAlt.has(v.o)))return;
 if(raw.some(v=>intradosAlt.has(v.o)))throw Error('C15 and C10 physical groups must remain independent');
 const out=[],nextSpans=[];let end=0;
 for(const item of raw){const src=item.o,source=capitalAlt.get(src)?.on??src.geometry,g=source.clone().applyMatrix4(transform(src)),n=(g.index?.count??g.attributes.position.count)/3;
 nextSpans.push({owner:item.owner,start:end,end:end+n});end+=n;out.push(g);}
 const g=mergeGeometries(out,false);for(let a of out)a.dispose();if(!g)throw Error('C15 original batch failed');g.computeBoundingBox();g.computeBoundingSphere();
 capitalAlt.set(o,{off:o.geometry,on:g,spansOff:spans,spansOn:spans?nextSpans:null});
}
function capitalReceiverMaps(){
 for(const [o,q] of capitalAlt){const old=q.off.attributes.solContact;if(!old)continue;
 if(!q.spansOff||!q.spansOn)throw Error('C15 unexpected receiver classification');
 const flags=new Map();for(let s of q.spansOff){let flag=null;for(let i=s.start*3;i<s.end*3;i++){const x=old.getX(q.off.index?q.off.index.getX(i):i);if(flag===null)flag=x;else if(flag!==x)throw Error('C15 non-owner receiver mask, fail closed');}flags.set(s.owner,flag??0);}
 const data=new Uint8Array(q.on.attributes.position.count);for(let s of q.spansOn)for(let i=s.start*3;i<s.end*3;i++)data[q.on.index?q.on.index.getX(i):i]=flags.get(s.owner);q.on.setAttribute('solContact',new T.BufferAttribute(data,1));
 }
}
"""
i=t.index('function mergeStaticRoot(');t=t[:i]+helper+t[i:]
a="stageIntrados(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));"
assert t.count(a)==1;t=t.replace(a,a+"stageCapital(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));")
a="stageIntrados(m,arr,x=>x.matrixWorld,spans);"
assert t.count(a)==1;t=t.replace(a,a+"stageCapital(m,arr,x=>x.matrixWorld,spans);")
a=" state.masonryLayer="
assert t.count(a)==1;t=t.replace(a,""" const capital=installCapitalProfiles(T,root,{enabled:false});for(const q of capital.chosen)capitalAlt.set(q.o,{off:q.src,on:q.dst,spansOff:null,spansOn:null});
 state.masonryLayer=""")
a=" if(!new URLSearchParams(location.search).has('intrados-base'))window.intradosMode(true);"
assert t.count(a)==1;t=t.replace(a,a+"""
 capitalReceiverMaps();let capitalOn=false;
 window.capitalMode=on=>{capitalOn=!!on;for(const[o,q]of capitalAlt){o.geometry=capitalOn?q.on:q.off;if(q.spansOff)cityBatchMeta.set(o,capitalOn?q.spansOn:q.spansOff);}reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return capitalOn;};
 window.capitalProbe=()=>({enabled:capitalOn,selected:capital.chosen.map(q=>({owner:q.r.owner,kind:q.r.kind,old:q.r.oldTriangles,on:q.r.newTriangles})),batches:Array.from(capitalAlt).filter(([o,q])=>q.spansOff).map(([o,q])=>({name:o.name,actual:(o.geometry.index?.count??o.geometry.attributes.position.count)/3,off:(q.off.index?.count??q.off.attributes.position.count)/3,on:(q.on.index?.count??q.on.attributes.position.count)/3,visible:o.visible,correct:o.geometry===(capitalOn?q.on:q.off),currentSpans:(capitalOn?q.spansOn:q.spansOff).length})),intradosProtected:intradosProbe().batches.every(q=>q.currentCorrect)});
 if(!new URLSearchParams(location.search).has('capital-base'))window.capitalMode(true);
""")
raw='\n'.join((h,(q/'art-kit.source.js').read_text(),t)).encode()
es=q.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
bundle=subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=q,input=raw,capture_output=True,check=True).stdout
pack=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode()
before,r=(old/'C10-compact.html').read_text().split('const packed="',1);_,after=r.split('"',1)
data=(before+'const packed="'+pack+'"'+after).encode();f=out/'C15-compact.html';f.write_bytes(data);print(f,len(data),hashlib.sha256(data).hexdigest());(out/'exact-injected-entry-tail.mjs').write_text(t)
