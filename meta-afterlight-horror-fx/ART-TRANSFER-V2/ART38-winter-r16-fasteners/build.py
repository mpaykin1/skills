from pathlib import Path
import hashlib,json
base=Path('/tmp/infinite-winter-r15-art14/WinterInfinity-R15.html')
b=base.read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest();assert sha(b)=='41dbfcf4373af3fcdbb1fdebb3a22e6a4b5b8b5b5e968fa1338be7c0b5180bd9';s=b.decode()
edits=[]
def rep(a,c):
 global s
 assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,c,1);edits.append((a,c))
# Preserve exact original pack bytes, append separate small source-derived geometry only.
p=s.index('const WINTER_CAGE_PACK=');q=s.index(';',p)+1;originalPack=s[p:q];supp=Path('fastener-pack.json').read_text().strip()
rep(originalPack,originalPack+'\nconst WINTER_FASTENER_PACK='+supp+';')
a=s.index('function createWinterCageStock');z=s.index('function createWinterAssetRenderer',a);old=s[a:z];x=old
def inner(a,c):
 global x
 assert x.count(a)==1,(a[:80],x.count(a));x=x.replace(a,c,1)
inner('const catalog=new Map(pack.map(p=>[p.id,p])),models=new Map(),buffers=new Map(),batches=new Map();let on=true,mask=false,triangles=0,instances=0;',
'''const catalog=new Map(pack.map(p=>[p.id,p])),supplement=new Map(WINTER_FASTENER_PACK.map(p=>[p.id,p])),models=new Map(),buffers=new Map(),batches=new Map();let on=true,mask=false,fastenerMode=1,fastenerTriangles=0,triangles=0,instances=0;''')
inner('function queue(m,origin,s,yaw,phase){','''function augmented(m){
  const id=m.id+':ART38';if(models.has(id))return models.get(id);const p=supplement.get(m.id);if(!p)return m;
  const raw=unifiedUnpack(p.blob,p.verticesBytes+p.indicesBytes),v=new Float32Array(raw.buffer,raw.byteOffset,p.verticesBytes/4),i=new Uint16Array(raw.buffer,raw.byteOffset+p.verticesBytes,p.indicesBytes/2),offset=m.V.length/7;
  if(offset+v.length/7>=65536||i.some(n=>n>=v.length/7))throw Error('ART38 geometry indexing');
  const V=new Float32Array(m.V.length+v.length),I=new Uint16Array(m.I.length+i.length);V.set(m.V);V.set(v,m.V.length);
  I.set(m.I.subarray(0,m.opaqueIndices));for(let j=0;j<i.length;j++)I[m.opaqueIndices+j]=i[j]+offset;
  I.set(m.I.subarray(m.opaqueIndices),m.opaqueIndices+i.length);
  const n={...m,id,V,I,opaqueIndices:m.opaqueIndices+i.length,fastenerTriangles:i.length/3};models.delete(m.id);models.set(id,n);return n;
 }
 function queue(m,origin,s,yaw,phase){''')
inner('triangles+=m.I.length/3;instances++;','triangles+=m.I.length/3;fastenerTriangles+=m.fastenerTriangles||0;instances++;')
inner('triangles=instances=0;','triangles=instances=fastenerTriangles=0;')
inner("h=model(id),a=model(p.proto.name+'-'+id+'-arm')","h=fastenerMode?(models.get(id+':ART38')||augmented(model(id))):model(id),a=model(p.proto.name+'-'+id+'-arm')")
inner('return {cageOn:on,cageMask:mask,','return {fastenerMode,fastenerTriangles,cageOn:on,cageMask:mask,')
inner('setMask:v=>{mask=!!v;},get mask(){return mask;}','setMask:v=>{mask=!!v;},setFastener:v=>{if(![0,1,2].includes(v))throw Error("fastener mode");if(!!v!==!!fastenerMode){for(let id of supplement.keys())for(let key of [id,id+":ART38"]){models.delete(key);const b=buffers.get(key);if(b){gl.deleteVertexArray(b.va);gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ei);buffers.delete(key);}}}fastenerMode=v;},get fastenerMode(){return fastenerMode;},get mask(){return mask;}')
rep(old,x)
a=s.index('function createWinterAssetRenderer');z=s.index('const WINTER_DONORS=',a);old=s[a:z];x=old
inner('uniform int cageMask,patinaMode;','uniform int cageMask,patinaMode,fastenerMode;')
inner('if(M==253||M==280){','if((M==285||M==286)&&fastenerMode==2){col=vec4(251./255.,3./255.,247./255.,1.);return;}\n if(M==253||M==280||M==285||M==286){')
inner("'cageMask','patinaMode']","'cageMask','patinaMode','fastenerMode']")
inner('gl.uniform1i(l.patinaMode,patinaMode);lights','gl.uniform1i(l.patinaMode,patinaMode);gl.uniform1i(l.fastenerMode,cages.fastenerMode);lights')
inner('cageMask:cages.setMask,patina:','cageMask:cages.setMask,fastener:cages.setFastener,patina:')
rep(old,x)
rep('cageMask:assets.cageMask,patina:assets.patina,prefetch:','cageMask:assets.cageMask,patina:assets.patina,fastener:assets.fastener,prefetch:')
# Exact reversibility by independently undoing all scoped edits. Everything else is byte-for-byte original.
t=s
for a,c in reversed(edits):assert t.count(c)==1;t=t.replace(c,a,1)
assert t.encode()==b
assert s.count(originalPack)==1
out=Path('WinterInfinity-R16-ART38.html');out.write_bytes(s.encode())
r={'baselineSha':sha(b),'candidateSha':sha(out.read_bytes()),'baselineBytes':len(b),'candidateBytes':out.stat().st_size,'delta':out.stat().st_size-len(b),'exactOriginalPack':True,'reversibleScopedEdits':len(edits),'exactReverse':True,'sourceSupplementSha':sha(supp.encode())}
Path('build-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
