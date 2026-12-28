"""Pack source-indexed CNC template; keep double/f32 arithmetic at author time. Encoding incidence and <=2 um local xyz."""
from fixture_codec import encode,decode
import numpy as np
import json,struct,base64,collections,math
from pathlib import Path
p=Path(__file__).parent;q=json.loads((p/'fixtures-welded.json').read_text());b=bytearray();c={'stock':len(q),'from':sum(v['volumeBefore'] for v in q),'to':sum(v['volumeAfter'] for v in q)}; stats={};exact={}
for r in q:
 assert len(r['ix'])%3==0 and len(r['p'])>3 and r['volumeAfter']>1e-12, (r['id'],r['tag'],r['volumeAfter'])
 v=r['p'];ix=r['ix'];lo=[min(a[k] for a in v) for k in range(3)];hi=[max(a[k] for a in v) for k in range(3)];assert len(v)<65530
 b.extend(struct.pack('<HH6f',len(v),len(ix),*lo,*hi));cc=[round(65535*(v[i][j]-lo[j])/(hi[j]-lo[j] or 1))for i in range(len(v))for j in range(3)];b.extend(struct.pack('<'+'H'*len(cc),*cc));b.extend(struct.pack('<'+('B' if len(v)<256 else 'H')*len(ix),*ix))
 arr=np.asarray(v,np.float64);faces=np.array(ix).reshape(-1,3);lo32=np.array(lo,dtype=np.float32).astype(float);hi32=np.array(hi,dtype=np.float32).astype(float)
 decoded=(lo32+(hi32-lo32)*np.array(cc).reshape(-1,3)/65535).astype(np.float32).astype(float);tr=decoded[faces];small=np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1)<1e-11
 tr32=tr.astype(np.float32);small |= np.linalg.norm(np.cross(tr32[:,1]-tr32[:,0],tr32[:,2]-tr32[:,0]),axis=1)<1e-11
 if small.any():exact[r['id']]={str(i):v[i]for i in np.unique(faces[small].ravel()).tolist()}
 s=stats.setdefault(r['tag'],{'n':0,'cut':0,'before':0,'after':0,'nonManifold':[]});s['n']+=1;s['cut']+=abs(r['volumeBefore']-r['volumeAfter'])>1e-9;s['before']+=r['volumeBefore'];s['after']+=r['volumeAfter'];s['nonManifold'] +=[r['id']] if r['topology']!=[0,0] else []
comp=encode(b);assert decode(comp)==b
(p/'fitting-exact-verts.json').write_text(json.dumps(exact,separators=(',',':')))
c.update(exactShims={k:len(v)for k,v in exact.items()},binaryBytes=len(b),gzipRecipeBytes=len(comp),decodedSHA256=__import__('hashlib').sha256(b).hexdigest(),byType=stats);print(json.dumps(c));(p/'machining-volume.json').write_text(json.dumps(c,indent=2));(p/'rail-fittings-stock.mjs').write_text("export const CUT_STOCK='"+base64.b64encode(comp).decode()+"';\nexport const EXACT_FITTING_VERTICES="+json.dumps(exact,separators=(',',':'))+";\n")
