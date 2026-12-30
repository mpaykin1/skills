from pathlib import Path
import json,hashlib,zlib,zstandard as z,re,subprocess,struct,numpy as np,sys
P=Path.cwd();R=P.parent/'time-bridge-r13b-readable';T=P.parent/'time-bridge-r12-texture-test';m=json.loads((R/'build-receipt.json').read_text());mt=json.loads((T/'build-receipt.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest();b=(R/'Time13.html').read_bytes();assert sha(b)==m['candidate']
old=(R/'runtime-candidate.js').read_text();ob=(R/'hand-bundle.js').read_text()
hq='--hq' in sys.argv
(P/'hints.mjs').write_bytes((P/('full-hints.mjs' if hq else 'lod-hints.mjs')).read_bytes())
es='/tmp/a02-r19-boot/runtime/node_modules/@esbuild/linux-x64/bin/esbuild'
nb=subprocess.run([es,'actual-hand-host.mjs','--bundle','--format=iife','--global-name=ExactHandHost','--target=es2020'],capture_output=True,check=True).stdout.decode()
(P/'hand-bundle.js').write_text(nb);assert old.count(ob)==1;s=old.replace(ob,nb)
mini=lambda s:subprocess.run([es,'--minify','--target=es2020'],input=s.encode(),capture_output=True,check=True).stdout
prior=mini(old);assert sha(prior)==m['runtime_sha'];main=mini(s)
sizes=[1945640,1797732,1191680];city=(T/'source-restored.raw').read_bytes()[:sum(sizes)]
names=['Robo-Hand-2K.glb','SciFi-Hand-Glove-2K.glb'];assets=[((T if hq else P)/'candidate'/n).read_bytes() for n in names]
full=city+b''.join(assets)+main
shared=((T/'Robo-Hand-2K-1.webp') if hq else (P/'shared.webp')).read_bytes();first=full.find(shared);second=full.find(shared,first+len(shared));assert first>=0 and second>first+len(shared) and full.find(shared,second+len(shared))<0
raw=full[:second]+full[second+len(shared):];assert raw[:second]+raw[first:first+len(shared)]+raw[second:]==full
def read(b):
 n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),28+n
old_rec=json.loads((T/'recipes.json').read_text());recipes=[];oo=no=sum(sizes)
for name,new in zip(names,assets):
 oldg=(T/'candidate'/name).read_bytes();jo,ho=read(oldg);jn,hn=read(new)
 for ao,an in zip(jo['accessors'],jn['accessors']):
  vo=jo['bufferViews'][ao['bufferView']];vn=jn['bufferViews'][an['bufferView']];so=oo+ho+vo.get('byteOffset',0);sn=no+hn+vn.get('byteOffset',0)
  rr=next(r for r in old_rec if r[0]==so)
  if sn>second:sn-=len(shared)
  assert vn['byteLength']%(rr[2]*4)==0
  recipes.append([sn,vn['byteLength'],rr[2],rr[3]])
 oo+=len(oldg);no+=len(new)
recipes.sort();assert len(recipes)==44 and all(a[0]+a[1]<=b[0] for a,b in zip(recipes,recipes[1:]))
def enc(x,n,mode):
 a=np.frombuffer(x,dtype='<u4').reshape(-1,n).copy()
 if mode==2:a[1:]=a[1:]^a[:-1]
 elif mode in [3,4]:
  a[1:]=a[1:]-a[:-1]
  if mode==4:a=np.bitwise_xor(a<<1,(a.view('<i4')>>31).view('<u4'))
 return a.view('u1').reshape(-1,n*4).T.tobytes()
encoded=bytearray(raw)
for start,n,lanes,mode in recipes:encoded[start:start+n]=enc(raw[start:start+n],lanes,mode)
packed=z.ZstdCompressor(level=15).compress(encoded);assert z.ZstdDecompressor().decompress(packed)==encoded
flag=b'<script id="exact-sourcepack" type="application/octet-stream">';start=b.index(flag)+len(flag);end=b.index(b'</script>',start);pre=b[:start];su=b[end:];oldpacked=int(re.search(rb"unpack125\(document\.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1])
def sub(a,c,d):
 assert a.count(c)==1,(c[:100],a.count(c));return a.replace(c,d)
su=sub(su,f"unpack125(document.getElementById('exact-sourcepack').textContent,{oldpacked})".encode(),f"unpack125(document.getElementById('exact-sourcepack').textContent,{len(packed)})".encode())
su=sub(su,f"p.length!=={m['raw_b']}||crc32(p)!=={m['raw_crc_encoded']}".encode(),f"p.length!=={len(raw)}||crc32(p)!=={zlib.crc32(encoded)}".encode())
su=sub(su,b"restoreHandPlanes(p,"+json.dumps(old_rec,separators=(',',':')).encode()+b");",b"restoreHandPlanes(p,"+json.dumps(recipes,separators=(',',':')).encode()+b");")
su=sub(su,f"crc32(p)!=={m['raw_crc_original']}".encode(),f"crc32(p)!=={zlib.crc32(raw)}".encode())
new_sizes=sizes+list(map(len,assets));old_sizes=mt['source_regions']
old='sourceRegions(p,'+json.dumps(old_sizes,separators=(',',':'))+f",{mt['first']},{mt['second']},{mt['shared_image_b']})"
new='sourceRegions(p,'+json.dumps(new_sizes,separators=(',',':'))+f',{first},{second},{len(shared)})';su=sub(su,old.encode(),new.encode())
su=sub(su,f'parts.main.length!=={len(prior)}'.encode(),f'parts.main.length!=={len(main)}'.encode())
a=f"encodedBytes:{oldpacked},handPlaneRanges:44,encodedCRC:{m['raw_crc_encoded']},rawBytes:p.length,crc32:{m['raw_crc_original']}".encode();c=f"encodedBytes:{len(packed)},handPlaneRanges:44,encodedCRC:{zlib.crc32(encoded)},rawBytes:p.length,crc32:{zlib.crc32(raw)}".encode();su=sub(su,a,c)
pre=pre.replace(b'META Time Bridge 13',b'META Time Bridge 15')
alpha=bytes(x for x in range(128) if x not in(0,13,60));pad=packed+b'\0'*((-len(packed))%6);buf=bytearray(len(pad)//6*7)
for k in range(0,len(pad),6):
 v=int.from_bytes(pad[k:k+6],'big');j=k//6*7+6
 for x in range(7):v,r=divmod(v,125);buf[j-x]=alpha[r]
out=pre+buf+su;suffix='HQ' if hq else '';(P/('Time15'+suffix+'.html')).write_bytes(out);(P/('runtime'+suffix+'.js')).write_text(s)
r={'base':sha(b),'candidate':sha(out),'before':len(b),'after':len(out),'saved':len(b)-len(out),'asset_hashes':mt['asset_hashes'][:3]+[sha(x) for x in assets],'runtime_sha':sha(main),'raw_crc_encoded':zlib.crc32(encoded),'raw_crc_original':zlib.crc32(raw),'raw_b':len(raw),'source_regions':new_sizes};(P/('build-receipt'+suffix+'.json')).write_text(json.dumps(r,indent=2));print(r,flush=True)
