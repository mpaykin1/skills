"""Independent scoped dynamic emitter candidate from exact R17, not R18 HOLD."""
from pathlib import Path
import re,json,zlib,zstandard as z,hashlib,subprocess,time
P=Path.cwd();B=P.parent/'neon-city-r17-vct/r17-candidate';R=P.parent/'time-bridge-r1/r4-source'
sha=lambda b:hashlib.sha256(b).hexdigest()
b=(B/'NeonCityR17.html').read_bytes();pr=json.load(open(B/'build-receipt.json'));assert sha(b)==pr['candidate']=='26624e3bf1db433bebecb0d4fc5f7248fbe9e1898c1b97cfbdbf326132d49d43'
orig=(B/'runtime-R17.js').read_text();q=orig
basis=(P/'dynamic-basis-private.bin').read_bytes();br=json.load(open('basis-receipt.json'));assert br['status']=='SCOPED_PASS' and len(basis)==316368 and sha(basis)==br['dynamicBasisSHA']
def ch(s,a,b):
 assert s.count(a)==1,(a[:110],s.count(a));return s.replace(a,b)
q=ch(q,'let neonGIEnabled=true,neonGIDebug=0;','let neonGIEnabled=true,neonGIDebug=0,neonGIDynamicEnabled=true,neonGIDynamicDebug=0;')
q=ch(q,'uniform highp sampler3D neonGIAtlas;','uniform highp sampler3D neonGIAtlas;\nuniform highp sampler3D neonGIDynamicAtlas;\nuniform float neonGIDynamicEnabled,neonGIDynamicDebug;')
q=ch(q,'vec3 neonGIReceiver(vec3 p,vec3 normal){','''vec3 dynamicNeonGILobe(int k,vec3 q){
 vec3 cell=vec3(float(k%3),float(k/3),0.)*26.;
 return texture(neonGIDynamicAtlas,(cell+1.+q*24.)/vec3(78.,52.,26.)).rgb;
}
vec3 neonGIReceiver(vec3 p,vec3 normal,float t,out float dynamicMask){
 dynamicMask=0.;''')
q=ch(q,'return min(radiance*.44,vec3(.12))*fade;','''vec3 original=min(radiance*.44,vec3(.12))*fade;
 if(neonGIDynamicEnabled>.5&&neonGIRegion==3){
  // Exact R15 flicker source emitter 248, disjoint from static radiance in region3.
  float pulse=.82+.18*sin(t*7.0+248.*3.17)*sin(t*19.+248.);
  vec3 dyn=dynamicNeonGILobe(n.x<0.?0:1,q)*n.x*n.x+dynamicNeonGILobe(n.y<0.?2:3,q)*n.y*n.y+dynamicNeonGILobe(n.z<0.?4:5,q)*n.z*n.z;
  vec3 combined=min((radiance+dyn*pulse)*.44,vec3(.12))*fade;
  vec3 change=combined-original;dynamicMask=max(max(change.x,change.y),change.z);
  return combined;
 }
 return original;''')
q=ch(q,'vec3 gi=neonGIReceiver(P,N);','''float dynamicMask;vec3 gi=neonGIReceiver(P,N,time,dynamicMask);
  if(neonGIDynamicDebug>.5&&dynamicMask>0.){outColor=vec4(251./255.,3./255.,247./255.,1.);emission=vec4(0.);return;}''')
helper='''function createNeonGIDynamicTexture(gl,bytes){
 const w=78,h=52,d=26,unit=15;
 if(!(bytes instanceof Uint8Array)||bytes.length!==w*h*d*3)throw Error('dynamic neon GI cache length');
 if(gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<78||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=unit)return null;
 const old=gl.getParameter(gl.UNPACK_ALIGNMENT),active=gl.getParameter(gl.ACTIVE_TEXTURE);
 gl.activeTexture(gl.TEXTURE0+unit);const previous=gl.getParameter(gl.TEXTURE_BINDING_3D);
 const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,tx);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,w,h,d,0,gl.RGB,gl.UNSIGNED_BYTE,bytes);
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,old);gl.bindTexture(gl.TEXTURE_3D,previous);gl.activeTexture(active);if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(tx);return null;}return tx;
}'''
q=ch(q,'const neonGITexture=createNeonGITexture(gl,window.__neonGIRaw);',helper+'\n const neonGITexture=createNeonGITexture(gl,window.__neonGIRaw);\n const neonGIDynamicTexture=createNeonGIDynamicTexture(gl,window.__neonGIDynamicRaw);')
q=ch(q,"'neonGIAtlas','neonGIEnabled','neonGIDebug'","'neonGIAtlas','neonGIDynamicAtlas','neonGIDynamicEnabled','neonGIDynamicDebug','neonGIEnabled','neonGIDebug'")
q=ch(q,'gl.uniform1i(gu.neonGIAtlas,14);','''gl.uniform1i(gu.neonGIAtlas,14);
  gl.uniform1f(gu.neonGIDynamicEnabled,neonGIDynamicTexture&&neonGIDynamicEnabled?1:0);
  gl.uniform1f(gu.neonGIDynamicDebug,neonGIDynamicDebug);
  // Set both sampler uniforms even in fallback, avoiding type alias with default sampler unit0.
  gl.uniform1i(gu.neonGIDynamicAtlas,neonGIDynamicTexture?15:14);
  if(neonGIDynamicTexture){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_3D,neonGIDynamicTexture);}''')
q=ch(q,'window.__cityQA={setNeonGI:',"""window.__cityQA={setNeonGIDynamic:v=>neonGIDynamicEnabled=!!v,setNeonGIDynamicDebug:v=>neonGIDynamicDebug=v?1:0,neonGIDynamicStats:()=>({enabled:neonGIDynamicEnabled,capability:!!neonGIDynamicTexture,region:3,emitter:248,bytes:316368,pulse:.82+.18*Math.sin(time*7+248*3.17)*Math.sin(time*19+248)}),setNeonGI:""")
(P/'runtime-R19GI.js').write_text(q);(P/'create-dynamic-texture.mjs').write_text('export '+helper+'\n')
flag=b'<script id="exact-sourcepack" type="application/octet-stream">';i=b.index(flag)+len(flag);j=b.index(b'</script>',i);s=b[i:j];su=b[j:]
pl=int(re.search(rb"unpack125\(document.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);alpha=bytes(k for k in range(128)if k not in(0,13,60));lookup={v:i for i,v in enumerate(alpha)}
def unpack(s,n):
 out=bytearray()
 for k in range(0,len(s),7):
  v=0
  for x in s[k:k+7]:v=v*125+lookup[x]
  out.extend(v.to_bytes(6,'big'))
 return bytes(out[:n])
def pack(s):
 out=bytearray();s=s+b'\0'*((-len(s))%6)
 for k in range(0,len(s),6):
  v=int.from_bytes(s[k:k+6],'big');a=[0]*7
  for j in range(6,-1,-1):v,d=divmod(v,125);a[j]=alpha[d]
  out.extend(a)
 return bytes(out)
raw=z.ZstdDecompressor().decompress(unpack(s,pl));assert zlib.crc32(raw)==pr['raw_crc'] and len(raw)==pr['raw_bytes']
m=json.load(open(R/'r4/world-manifest.json'));meta={k:m[k]for k in ['assets','layout','streetProps','road','bridge','componentRuns','footPads','events','windowAnchors']}
decoder=(R/'vendor/meshopt_decoder.mjs').read_text().replace('export { MeshoptDecoder };','');vfx=re.sub(r'(?m)^export\s+','',(R/'r4/industrial-vfx.mjs').read_text());street=(R/'r4/approved-street-bundle-minimal.js').read_text()
def js(runtime):return street+'\nconst ASSET_PAYLOAD='+json.dumps(meta,separators=(',',':'))+';for(let i=0;i<ASSET_PAYLOAD.assets.length;i++)ASSET_PAYLOAD.assets[i].bytes=window.__sourceRawRegions[i];\n'+decoder+'\n'+vfx+'\n(function(){\n'+runtime+'\n})();'
es='/tmp/a02-r19-boot/runtime/node_modules/@esbuild/linux-x64/bin/esbuild';mini=lambda s:subprocess.run([es,'--minify','--target=es2020'],input=s.encode(),capture_output=True,check=True).stdout
prev=mini(js(orig));assert raw.endswith(prev);prefix=raw[:-len(prev)];main=mini(js(q));new=prefix+basis+main;assert new[:len(prefix)]==prefix
opts={};best=None
for level in (19,22):
 t=time.monotonic();v=z.ZstdCompressor(level=level).compress(new);opts[level]=len(v);print(level,len(v),time.monotonic()-t,flush=True)
 if best is None or len(v)<len(best):best=v;bestLvl=level
assert z.ZstdDecompressor().decompress(best)==new
su=ch(su,f'crc32(p)!=={pr["raw_crc"]}'.encode(),f'crc32(p)!=={zlib.crc32(new)}'.encode())
su=ch(su,f".textContent,{pl})".encode(),f".textContent,{len(best)})".encode());su=ch(su,f'p.length!=={len(raw)}'.encode(),f'p.length!=={len(new)}'.encode())
su=ch(su,b'const source=new TextDecoder().decode(p.subarray(offset));',f'window.__neonGIDynamicRaw=p.slice(offset,offset+{len(basis)});offset+={len(basis)};if(crc32(window.__neonGIDynamicRaw)!=={zlib.crc32(basis)})throw Error("dynamic neon GI integrity");const source=new TextDecoder().decode(p.subarray(offset));'.encode())
out=b[:i]+pack(best)+su;(P/'NeonCityR19GI.html').write_bytes(out)
r={'priorSha':sha(b),'candidateSha':sha(out),'bytes':len(out),'delta':len(out)-len(b),'protectedPrefixBytes':len(prefix),'protectedPrefixSha':sha(prefix),'prefixExact':True,'dynamicBasisSHA':sha(basis),'dynamicBasisCRC':zlib.crc32(basis),'dynamicBasisBytes':len(basis),'singleQualifiedRegion':3,'emitter':248,'newSamplers':1,'newPasses':0,'newDraws':0,'additionalSamplesOnlyRegion3':3,'capabilityFallback':True,'newRawBytes':len(new),'newRawCRC':zlib.crc32(new),'packedLevel':bestLvl,'packedOptions':opts,'status':'CPU/native source basis only; integrated scene native pending'}
(P/'build-receipt.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
