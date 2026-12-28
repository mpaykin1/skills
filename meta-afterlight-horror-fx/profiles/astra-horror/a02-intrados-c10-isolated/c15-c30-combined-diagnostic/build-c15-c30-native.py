"""Exact C15 A/B source plus independent detached-when-OFF C30 source. Diagnostic only."""
from pathlib import Path as P
import gzip,base64,hashlib,subprocess
p=P.cwd();q=p.parent/'a02-r18-water-r2-kiosk-k4-microprofile';old=P('/tmp/a02-c15-native');out=P('/tmp/a02-c15-c30-native');out.mkdir(exist_ok=True)
assert hashlib.sha256((old/'C15-compact.html').read_bytes()).hexdigest()=='820d01b1a37259afe0f1c862977cf33b15a1b0867ae3b13b1dc6ec6d2e7702ba'
assert hashlib.sha256((p/'quay-remnants-source.mjs').read_bytes()).hexdigest()=='2f25575765fc16823b170d3400cd7c4ba168b7de3785e500b23cbbde2b3892c7'
h=(q/'entry-head.mjs').read_text()+"\nimport {installIntradosDepthSource} from '../a02-astra-arcade-c10/intrados-depth-source.mjs';\nimport {installCapitalProfiles} from '../a02-astra-arcade-c10/capital-profile-source.mjs';\nimport {installQuayRemnants} from '../a02-astra-arcade-c10/quay-remnants-source.mjs';\n"
t=(old/'exact-injected-entry-tail.mjs').read_text()
a="const capital=installCapitalProfiles(T,root,{enabled:false});for(const q of capital.chosen)capitalAlt.set(q.o,{off:q.src,on:q.dst,spansOff:null,spansOn:null});"
assert t.count(a)==1;t=t.replace(a,a+"""
 // Build on exact pre-batching physical donor, but detach entirely until a real ON toggle.
 // All original source indexing, RNG, rain/SOL, and batching see the same old root while OFF.
 const quay=installQuayRemnants(T,root,{enabled:false});quay.group.removeFromParent();
""")
a="capitalReceiverMaps();let capitalOn=false;\n window.capitalMode=on=>{capitalOn=!!on;for(const[o,q]of capitalAlt){o.geometry=capitalOn?q.on:q.off;if(q.spansOff)cityBatchMeta.set(o,capitalOn?q.spansOn:q.spansOff);}reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return capitalOn;};"
b="""capitalReceiverMaps();let capitalOn=false,quayOn=false;
 const setCapitalRaw=on=>{capitalOn=!!on;for(const[o,q]of capitalAlt){o.geometry=capitalOn?q.on:q.off;if(q.spansOff)cityBatchMeta.set(o,capitalOn?q.spansOn:q.spansOff);}};
 const setQuayRaw=on=>{quayOn=!!on;quay.mode(quayOn);
   if(quayOn){if(quay.group.parent!==root)root.add(quay.group);if(!pickRoots.includes(quay.group))addProp(quay.group,false);root.updateMatrixWorld(true);for(const o of quay.parts){if(!colliders.includes(o))colliders.push(o);o.userData.aabb=new T.Box3().setFromObject(o);}}
   else {quay.group.removeFromParent();pickRoots=pickRoots.filter(o=>o!==quay.group);for(let i=colliders.length-1;i>=0;i--)if(quay.parts.includes(colliders[i]))colliders.splice(i,1);}
   state.route=sampleRoute();
 };
 window.combinedMode=(a,b)=>{setCapitalRaw(a);setQuayRaw(b);reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return {capitalOn,quayOn};};
 window.capitalMode=on=>window.combinedMode(on,quayOn);
 window.quayMode=on=>window.combinedMode(capitalOn,on);
 window.quayProbe=()=>({enabled:quayOn,attached:quay.group.parent===root,visible:quay.group.visible,pick:pickRoots.includes(quay.group),colliders:colliders.filter(o=>quay.parts.includes(o)).length,parts:quay.parts.map(o=>({name:o.name,vertices:o.geometry.attributes.position.count,triangles:o.geometry.index.count/3,world:o.matrixWorld.elements,visible:o.visible})),source:quay.probe().source});
"""
assert t.count(a)==1;t=t.replace(a,b)
a="if(!new URLSearchParams(location.search).has('capital-base'))window.capitalMode(true);";assert t.count(a)==1
t=t.replace(a,"""const capitalDefault=!new URLSearchParams(location.search).has('capital-base'),quayDefault=!new URLSearchParams(location.search).has('quay-base');
 if(capitalDefault||quayDefault)window.combinedMode(capitalDefault,quayDefault);""")
raw='\n'.join((h,(q/'art-kit.source.js').read_text(),t)).encode();es=q.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
bundle=subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=q,input=raw,capture_output=True,check=True).stdout
pack=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode();pre,r=(old/'C15-compact.html').read_text().split('const packed="',1);_,post=r.split('"',1)
data=(pre+'const packed="'+pack+'"'+post).encode();f=out/'C15-C30-compact.html';f.write_bytes(data);print(f,len(data),hashlib.sha256(data).hexdigest());(out/'exact-injected-entry-tail.mjs').write_text(t)
