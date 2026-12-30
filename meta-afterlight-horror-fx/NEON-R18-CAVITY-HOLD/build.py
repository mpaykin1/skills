from pathlib import Path
import re,json,zlib,zstandard as z,hashlib,subprocess, time
P=Path.cwd();B=P.parent/'neon-city-r17-vct/r17-candidate';R=P.parent/'time-bridge-r1/r4-source'
sha=lambda b:hashlib.sha256(b).hexdigest()
b=(B/'NeonCityR17.html').read_bytes();pr=json.load(open(B/'build-receipt.json'));assert sha(b)==pr['candidate']=='26624e3bf1db433bebecb0d4fc5f7248fbe9e1898c1b97cfbdbf326132d49d43'
orig=(B/'runtime-R17.js').read_text();q=orig
atlas=(P/'cavity-ao.bin').read_bytes();ba=json.load(open('bake-receipt.json'));assert len(atlas)==87040 and sha(atlas)==ba['alphaSha256']
def ch(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
q=ch(q,'facadeReliefEnabled,facadeReliefDebug,facadeReceiver;','facadeReliefEnabled,facadeReliefDebug,facadeReceiver,facadeAOEnabled,facadeAODebug;')
q=ch(q,'vec3 facadeSample(sampler2D a,vec2 q,float band){\n return texture(a,vec2((2.+fract(q.x)*124.)/128.,(band*128.+2.+fract(q.y)*124.)/512.)).rgb;', 'vec4 facadeSample(sampler2D a,vec2 q,float band){\n return texture(a,vec2((2.+fract(q.x)*124.)/128.,(band*128.+2.+fract(q.y)*124.)/512.));')
q=ch(q,'inout float rough,inout float metal){\n float fade=facadeWeight', 'inout float rough,inout float metal,inout float cavityAO){\n float fade=facadeWeight')
for n in ('rust','moss','streak','chip'):
 q=ch(q,'vec3 '+n+'=facadeSample(atlas,','vec4 '+n+'=facadeSample(atlas,')
q=ch(q,'vec4 c=vec4(rust.b,moss.b,streak.b,chip.b)*w;','''vec4 c=vec4(rust.b,moss.b,streak.b,chip.b)*w;
 // Real Material Maker cavity data in alpha; no extra sample, no extra pass.
 vec4 cavity=(1.-vec4(rust.a,moss.a,streak.a,chip.a))*w;
 if(facadeAOEnabled>.5)cavityAO=1.-min(.18,.42*max(max(cavity.x,cavity.y),max(cavity.z,cavity.w)));''')
q=ch(q,' if(facadeReceiver>.5&&facadeReliefEnabled>.5){',' float facadeCavityAO=1.;\n if(facadeReceiver>.5&&facadeReliefEnabled>.5){')
q=ch(q,'applyFacadeRelief(facadeReliefTex,P,normalize(N),length(eye-P),paint,n,base,rough,metal);','''applyFacadeRelief(facadeReliefTex,P,normalize(N),length(eye-P),paint,n,base,rough,metal,facadeCavityAO);
  if(facadeAODebug>.5&&facadeCavityAO<.999999){outColor=vec4(251./255.,3./255.,247./255.,1.);emission=vec4(0.);return;}''')
q=ch(q,'vec3 c=base*(vec3(.27,.37,.43)+vec3(.45,.58,.65)*lam)', 'vec3 c=base*(vec3(.27,.37,.43)*facadeCavityAO+vec3(.45,.58,.65)*lam)')
q=ch(q,'let facadeReliefEnabled=true,facadeReliefDebug=false;','let facadeReliefEnabled=true,facadeReliefDebug=false,facadeAOEnabled=true,facadeAODebug=false;')
start=q.index('let facadeOffset=0;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,128,512')
end=q.index('gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);',start)
old=q[start:end];assert old.count('gl.texImage2D')==4
helper='''function interleaveFacadeAO(rgb,ao){
 if(rgb.length!==3*ao.length)throw Error('facade cavity interleave length');const r=new Uint8Array(4*ao.length);
 for(let i=0;i<ao.length;i++){r[4*i]=rgb[3*i];r[4*i+1]=rgb[3*i+1];r[4*i+2]=rgb[3*i+2];r[4*i+3]=ao[i];}
 return r;
}'''
(P/'interleave.mjs').write_text('export '+helper+'\n')
upl='''let facadeOffset=0,cavityOffset=0;
 '''+helper+'''
 for(let l=0;l<4;l++){
  const w=128>>l,h=4*w,plane=w*h;
  const rgb=window.__facadeRaw.subarray(facadeOffset,facadeOffset+plane*3);
  const ao=window.__facadeAORaw.subarray(cavityOffset,cavityOffset+plane);
  const rgba=interleaveFacadeAO(rgb,ao);
  gl.texImage2D(gl.TEXTURE_2D,l,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  facadeOffset+=plane*3;cavityOffset+=plane;
 }
 if(facadeOffset!==window.__facadeRaw.length||cavityOffset!==window.__facadeAORaw.length)throw Error('facade atlas length mismatch');
 '''
q=q[:start]+upl+q[end:]
q=ch(q,"'facadeReliefEnabled','facadeReliefDebug','facadeReceiver','neonGIAtlas'","'facadeReliefEnabled','facadeReliefDebug','facadeReceiver','facadeAOEnabled','facadeAODebug','neonGIAtlas'")
q=ch(q,'gl.uniform1f(gu.facadeReliefEnabled,facadeReliefEnabled?1:0);','gl.uniform1f(gu.facadeAOEnabled,facadeAOEnabled?1:0);gl.uniform1f(gu.facadeAODebug,facadeAODebug?1:0);gl.uniform1f(gu.facadeReliefEnabled,facadeReliefEnabled?1:0);')
q=ch(q,'setFacadeRelief:v=>facadeReliefEnabled=!!v,','setFacadeAO:v=>facadeAOEnabled=!!v,setFacadeAODebug:v=>facadeAODebug=!!v,facadeAOInfo:()=>({enabled:facadeAOEnabled,textureBytes:348160,extraBytes:87040,extraSamplers:0}),setFacadeRelief:v=>facadeReliefEnabled=!!v,')
(P/'runtime-R18.js').write_text(q)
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
prev=mini(js(orig));assert raw.endswith(prev)
prefix=raw[:-len(prev)];main=mini(js(q));new=prefix+atlas+main
assert new[:len(prefix)]==prefix
opts={}
best=None
for level in (19,22):
 t=time.monotonic();v=z.ZstdCompressor(level=level).compress(new);opts[level]=len(v);print(level,len(v),time.monotonic()-t,flush=True)
 if best is None or len(v)<len(best):best=v;bestLvl=level
assert z.ZstdDecompressor().decompress(best)==new
su=ch(su,f'crc32(p)!=={pr["raw_crc"]}'.encode(),f'crc32(p)!=={zlib.crc32(new)}'.encode())
su=ch(su,f".textContent,{pl})".encode(),f".textContent,{len(best)})".encode());su=ch(su,f'p.length!=={len(raw)}'.encode(),f'p.length!=={len(new)}'.encode())
su=ch(su,b'const source=new TextDecoder().decode(p.subarray(offset));',f'window.__facadeAORaw=p.slice(offset,offset+{len(atlas)});offset+={len(atlas)};if(crc32(window.__facadeAORaw)!=={zlib.crc32(atlas)})throw Error("facade cavity integrity");const source=new TextDecoder().decode(p.subarray(offset));'.encode())
out=b[:i]+pack(best)+su;(P/'NeonCityR18.html').write_bytes(out)
r={'priorSha':sha(b),'candidateSha':sha(out),'bytes':len(out),'delta':len(out)-len(b),'priorRawPrefixExact':True,'protectedPrefixBytes':len(prefix),'protectedPrefixSha':sha(prefix),'newAlphaBytes':len(atlas),'alphaSHA':sha(atlas),'alphaCRC':zlib.crc32(atlas),'nativeRGBA8TextureBytes':348160,'extraRuntimeSamplerCount':0,'extraDrawCount':0,'newRawBytes':len(new),'newRawCRC':zlib.crc32(new),'packedLevel':bestLvl,'packedOptions':opts,'preregisterSHA':sha((P/'preregister.json').read_bytes())}
(P/'build-receipt.json').write_text(json.dumps(r,indent=2));print(r)
