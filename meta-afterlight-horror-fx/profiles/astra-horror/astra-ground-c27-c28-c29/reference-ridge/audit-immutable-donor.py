"""Independent CPU comparison of stock geometry+material+transform arrays in the live OFF diagnostic track against canon R16 before and after original batching. Cannot certify WebGL pixels."""
from pathlib import Path as P
import hashlib,json,subprocess
p=P(__file__).resolve().parent;s=(p/'supported-cpu-generated.mjs').read_text();s=s[:s.index(' const paving=preparePaving(')]
test=''' const stock=root.children.find(o=>o.name==='curved embedded twin tram rails'&&(!DIAG||o.userData.immutableGround));if(!stock)throw Error('no real stock');stock.visible=true;stock.updateMatrixWorld(true);
 const H=b=>crypto.createHash('sha256').update(b).digest('hex');function snapshot(g){const rows=[];g.traverse(o=>{if(!o.isMesh)return;const atr={};for(const [k,a]of Object.entries(o.geometry.attributes)){atr[k]=[a.itemSize,a.normalized,H(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))];}const ix=o.geometry.index;const m=o.material;rows.push({name:o.name,matrix:o.matrixWorld.elements,index:ix?H(Buffer.from(ix.array.buffer,ix.array.byteOffset,ix.array.byteLength)):null,attribs:atr,colour:m.color?.toArray(),emissive:m.emissive?.toArray(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale?.toArray(),role:m.userData.std08?.role,visible:o.visible,receive:o.receiveShadow,cast:o.castShadow,type:m.type,cacheKey:m.customProgramCacheKey(),maps:[m.map,m.roughnessMap,m.metalnessMap,m.normalMap].map(t=>t?.image?.data?H(Buffer.from(t.image.data.buffer,t.image.data.byteOffset,t.image.data.byteLength)):null)});});return rows;};
 const bef=snapshot(stock);mergeStaticRoot(stock);stock.updateMatrixWorld(true);const aft=snapshot(stock);const Z=new Map();for(const row of [...bef,...aft]){const x=row.maps;row.maps=x.map(h=>{if(!h)return null;if(!Z.has(h))Z.set(h,Z.size);return Z.get(h)});}const rt={before:bef,after:aft,texHashes:[...Z.keys()]};fs.writeFileSync("donor-"+(DIAG?'candidate':'baseline')+".tmp.gz",zlib.gzipSync(JSON.stringify(rt)));console.log('role counts',bef.length,aft.length); }
import crypto from 'node:crypto';import fs from 'node:fs';import zlib from 'node:zlib';main().catch(e=>{console.error(e);process.exitCode=1});'''
for label,diag in [('baseline',False),('candidate',True)]:
 v=s if diag else s.replace("from './axis-architecture-runtime.mjs'","from '../drowned-city-reference-round16/architecture-reference.mjs'");v=v+test.replace('DIAG','true' if diag else 'false');f=p/('cpu-donor-'+label+'.generated.mjs');f.write_text(v);subprocess.run(['node',str(f)],cwd=p,check=True)
import gzip
A,B=[json.loads((gzip.decompress((p/('donor-'+k+'.tmp.gz')).read_bytes()))) for k in ['baseline','candidate']]
out={}
for k in ['before','after','texHashes']:
 names=[];changed={}
 for n,(a,b) in enumerate(zip(A[k],B[k])):
  if a==b:continue
  if k=='texHashes':names.append(n);continue
  d={q for q in a.keys()|b.keys() if a.get(q)!=b.get(q)}; names.append([n,a['name'],sorted(d)])
  for q in d:changed[q]=changed.get(q,0)+1
 out[k]={'counts':[len(x[k]) for x in [A,B]],'identical':A[k]==B[k],'actualDifferences':len(names),'fields':changed,'first':names[:12]}
(p/'source-off-geometry-material-comparison.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
