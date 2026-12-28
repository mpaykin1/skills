"""Exact C15+C30 diagnostic plus C09 seat; independent joint-batch variants, no old edits."""
from pathlib import Path as P
import gzip,base64,hashlib,subprocess
p=P.cwd();q=p.parent/'a02-r18-water-r2-kiosk-k4-microprofile';old=P('/tmp/a02-c15-c30-native');out=P('/tmp/a02-c09-c15-c30-native');out.mkdir(exist_ok=True)
assert hashlib.sha256((old/'C15-C30-compact.html').read_bytes()).hexdigest()=='dc705095da22e5b27964ac57a463ba4f50695e6c797ce36b0cb535d106b2023b'
assert hashlib.sha256((p/'cornice-seat-source.mjs').read_bytes()).hexdigest()=='2fd8e7ad18c40a69ccc25667c723c4e34033df86b0eba0b87f60ccbb652be70d'
h=(q/'entry-head.mjs').read_text()+"\nimport {installIntradosDepthSource} from '../a02-astra-arcade-c10/intrados-depth-source.mjs';\nimport {installCapitalProfiles} from '../a02-astra-arcade-c10/capital-profile-source.mjs';\nimport {installQuayRemnants} from '../a02-astra-arcade-c10/quay-remnants-source.mjs';\nimport {installCorniceSeat} from '../a02-astra-arcade-c10/cornice-seat-source.mjs';\n"
t=(old/'exact-injected-entry-tail.mjs').read_text()
helper="""
const corniceAlt=new Map();
function stageCornice(o,raw,transform,spans=null){
 if(!raw.some(v=>corniceAlt.has(v.o)))return;
 if(raw.some(v=>intradosAlt.has(v.o)))throw Error('C09/C10 source layouts must stay independent');
 const shared=raw.some(v=>capitalAlt.has(v.o)||corniceAlt.get(v.o)?.sharedCap);
 function variant(cap){
  const gs=[],ss=[];let end=0;for(const item of raw){let a=capitalAlt.get(item.o),c=corniceAlt.get(item.o),src=c?(cap?c.on1:c.on0):cap&&a?a.on:item.o.geometry,
   g=src.clone().applyMatrix4(transform(item.o)),n=(g.index?.count??g.attributes.position.count)/3;ss.push({owner:item.owner,start:end,end:end+n});end+=n;gs.push(g);}
  const g=mergeGeometries(gs,false);for(let z of gs)z.dispose();if(!g)throw Error('C09 physical combined source group merge failed');g.computeBoundingBox();g.computeBoundingSphere();return{g,ss};
 }
 const a=variant(false),b=shared?variant(true):a;
 corniceAlt.set(o,{off:o.geometry,on0:a.g,on1:b.g,spansOff:spans,spans0:spans?a.ss:null,spans1:spans?b.ss:null,sharedCap:shared});
}
function corniceReceiverMaps(){
 for(const [o,q]of corniceAlt){const old=q.off.attributes.solContact;if(!old)continue;if(!q.spansOff||!q.spans0||!q.spans1)throw Error('C09 unclassified actual receiver');const flags=new Map();
 for(const s of q.spansOff){let f=null;for(let i=s.start*3;i<s.end*3;i++){const x=old.getX(q.off.index?q.off.index.getX(i):i);if(f===null)f=x;else if(f!==x)throw Error('C09 receiver mask not uniform within old source owner');}flags.set(s.owner,f??0);}
 for(const [g,ss]of [[q.on0,q.spans0],[q.on1,q.spans1]]){const mask=new Uint8Array(g.attributes.position.count);for(const s of ss)for(let i=s.start*3;i<s.end*3;i++)mask[g.index?g.index.getX(i):i]=flags.get(s.owner);g.setAttribute('solContact',new T.BufferAttribute(mask,1));}
 }
}
"""
i=t.index('function mergeStaticRoot(');t=t[:i]+helper+t[i:]
a="stageCapital(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));";assert t.count(a)==1;t=t.replace(a,a+"stageCornice(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));")
a="stageCapital(m,arr,x=>x.matrixWorld,spans);";assert t.count(a)==1;t=t.replace(a,a+"stageCornice(m,arr,x=>x.matrixWorld,spans);")
a="const quay=installQuayRemnants(T,root,{enabled:false});quay.group.removeFromParent();";assert t.count(a)==1;t=t.replace(a,a+"""
 const seat=installCorniceSeat(T,root,{enabled:false});corniceAlt.set(seat.o,{off:seat.src,on0:seat.dst,on1:seat.dst,spansOff:null,spans0:null,spans1:null,sharedCap:false});
""")
a="capitalReceiverMaps();let capitalOn=false,quayOn=false;";assert t.count(a)==1;t=t.replace(a,"capitalReceiverMaps();corniceReceiverMaps();let capitalOn=false,quayOn=false,corniceOn=false;")
a="window.combinedMode=(a,b)=>{setCapitalRaw(a);setQuayRaw(b);reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return {capitalOn,quayOn};};\n window.capitalMode=on=>window.combinedMode(on,quayOn);\n window.quayMode=on=>window.combinedMode(capitalOn,on);"
b="""const expectedCapital=(o,q)=>{const c=corniceAlt.get(o);return corniceOn&&c?(capitalOn?c.on1:c.on0):capitalOn?q.on:q.off;};
 const setCorniceRaw=on=>{corniceOn=!!on;for(const[o,q]of corniceAlt){const cap=capitalAlt.get(o);o.geometry=corniceOn?(capitalOn?q.on1:q.on0):(capitalOn&&cap?cap.on:q.off);if(q.spansOff)cityBatchMeta.set(o,corniceOn?(capitalOn?q.spans1:q.spans0):(capitalOn&&cap?cap.spansOn:q.spansOff));}};
 window.tripleMode=(a,b,c)=>{setCapitalRaw(a);setCorniceRaw(c);setQuayRaw(b);reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return {capitalOn,quayOn,corniceOn};};
 window.combinedMode=(a,b)=>window.tripleMode(a,b,corniceOn);
 window.capitalMode=on=>window.tripleMode(on,quayOn,corniceOn);
 window.quayMode=on=>window.tripleMode(capitalOn,on,corniceOn);
 window.corniceMode=on=>window.tripleMode(capitalOn,quayOn,on);
 window.corniceProbe=()=>({enabled:corniceOn,source:{owner:seat.record.owner,old:seat.record.oldTriangles,on:seat.record.newTriangles,patches:seat.record.patches.map(p=>({title:p.title,area:p.measuredBearingAreaM2,seatY:p.seatY,actualSourceSeatSamples:p.actualSeatRays.length}))},batches:Array.from(corniceAlt).filter(([o,q])=>q.spansOff).map(([o,q])=>{const cap=capitalAlt.get(o),g=corniceOn?(capitalOn?q.on1:q.on0):(capitalOn&&cap?cap.on:q.off);return {name:o.name,actual:(o.geometry.index?.count??o.geometry.attributes.position.count)/3,base:(q.off.index?.count??q.off.attributes.position.count)/3,capOnly:cap?(cap.on.index?.count??cap.on.attributes.position.count)/3:null,seatOnly:(q.on0.index?.count??q.on0.attributes.position.count)/3,both:(q.on1.index?.count??q.on1.attributes.position.count)/3,correct:o.geometry===g,visible:o.visible,sharedCap:q.sharedCap,currentSpans:cityBatchMeta.get(o)?.length};})});
 window.corniceMacroTarget=()=>{const r=seat.record.patches[0],p=r.actualSeatRays.reduce((v,x)=>v.add(new T.Vector3(...x.world)),new T.Vector3()).multiplyScalar(1/r.actualSeatRays.length).add(new T.Vector3(0,.055,0)),eye=p.clone().add(new T.Vector3(-.93,.58,.18)),d=p.clone().sub(eye);return {point:p.toArray(),camera:[1.15,eye.toArray(),[Math.atan2(d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]],scope:'actual original rear seat point, diagnostic only'};};
"""
assert t.count(a)==1;t=t.replace(a,b)
a="correct:o.geometry===(capitalOn?q.on:q.off),currentSpans:(capitalOn?q.spansOn:q.spansOff).length"
b="correct:o.geometry===expectedCapital(o,q),currentSpans:cityBatchMeta.get(o)?.length"
assert t.count(a)==1;t=t.replace(a,b)
a="const capitalDefault=!new URLSearchParams(location.search).has('capital-base'),quayDefault=!new URLSearchParams(location.search).has('quay-base');\n if(capitalDefault||quayDefault)window.combinedMode(capitalDefault,quayDefault);"
b="const capitalDefault=!new URLSearchParams(location.search).has('capital-base'),quayDefault=!new URLSearchParams(location.search).has('quay-base'),corniceDefault=!new URLSearchParams(location.search).has('cornice-base');\n if(capitalDefault||quayDefault||corniceDefault)window.tripleMode(capitalDefault,quayDefault,corniceDefault);"
assert t.count(a)==1;t=t.replace(a,b)
raw='\n'.join((h,(q/'art-kit.source.js').read_text(),t)).encode();es=q.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
bundle=subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=q,input=raw,capture_output=True,check=True).stdout
pack=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode();pre,r=(old/'C15-C30-compact.html').read_text().split('const packed="',1);_,post=r.split('"',1)
data=(pre+'const packed="'+pack+'"'+post).encode();f=out/'C09-C15-C30-compact.html';f.write_bytes(data);print(f,len(data),hashlib.sha256(data).hexdigest());(out/'exact-injected-entry-tail.mjs').write_text(t)
