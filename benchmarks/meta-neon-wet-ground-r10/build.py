from pathlib import Path
import re,json,zlib,numpy as np,zstandard as z,hashlib,subprocess
P=Path.cwd();B=P.parent/'neon-city-r9-climbers';R=P.parent/'time-bridge-r1/r4-source';b=(B/'NeonCityR9.html').read_bytes();sha=lambda a:hashlib.sha256(a).hexdigest();base_sha=sha(b);assert base_sha=='6bf3152a7fcb987b29bad2ed45bff3235c81125397bdcd9ddce42e8efd831b1d'
m=json.loads((R/'r4/world-manifest.json').read_text());meta={k:m[k]for k in ['assets','layout','streetProps','road','bridge','componentRuns','footPads','events','windowAnchors']}
flag=b'<script id="exact-sourcepack" type="application/octet-stream">';start=b.index(flag)+len(flag);end=b.index(b'</script>',start);su=b[end:];pl=int(re.search(rb"unpack125\(document\.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);alpha=bytes(k for k in range(128)if k not in(0,13,60));lookup={v:i for i,v in enumerate(alpha)}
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
  for j in range(6,-1,-1):v,q=divmod(v,125);a[j]=alpha[q]
  out.extend(a)
 return bytes(out)
raw=z.ZstdDecompressor().decompress(unpack(b[start:end],pl));assets=[];o=0
for a in m['assets']:
 a0=raw[o:o+a['bytesLength']];assert sha(a0)==a['sha'];assets.append(a0);o+=len(a0)
pr=json.loads((B/'build.json').read_text());plantEnd=o+pr['plant_raw_bytes'];assert zlib.crc32(raw)==pr['raw_crc']
orig=(B/'runtime.js').read_text();decoder=(R/'vendor/meshopt_decoder.mjs').read_text().replace('export { MeshoptDecoder };','');vfx=re.sub(r'(?m)^export\s+','',(R/'r4/industrial-vfx.mjs').read_text());street=(R/'r4/approved-street-bundle-minimal.js').read_text()
def js(runtime):return street+'\nconst ASSET_PAYLOAD='+json.dumps(meta,separators=(',',':'))+';for(let i=0;i<ASSET_PAYLOAD.assets.length;i++)ASSET_PAYLOAD.assets[i].bytes=window.__sourceRawRegions[i];\n'+decoder+'\n'+vfx+'\n(function(){\n'+runtime+'\n})();'
es='/tmp/a02-r19-boot/runtime/node_modules/@esbuild/linux-x64/bin/esbuild';mini=lambda s:subprocess.run([es,'--minify','--target=es2020'],input=s.encode(),capture_output=True,check=True).stdout
assert mini(js(orig))==raw[plantEnd:],'R9 runtime must reproduce exactly'
def ch(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
s=ch(orig,'uniform sampler2D tex,normalMap,roughMap,reflectionImage,weatherTrim;', 'uniform sampler2D tex,normalMap,roughMap,reflectionImage,weatherTrim,wetMaskTex,wetMirrorDepth;uniform mat4 wetInvVP;uniform float terrainWetEnabled,wetDebug;')
s=ch(s,'\nvoid main(){\n vec3 n=normalize(N),V=normalize(eye-P),base;', '\n'+(P/'wet-optics.glsl').read_text()+'\nvoid main(){\n vec3 n=normalize(N),V=normalize(eye-P),base;')
s=ch(s,' // Bounded motivated visual light from each actual animated source effect, not global tint.', ''' if(terrainWetEnabled>.5&&isGround>.5&&reflectionEnabled>.5&&reflectionPass<.5){
 float tw=terrainWetCoverage(P,normalize(N));if(tw>.002){
  if(wetDebug>.5){outColor=vec4(251./255.,3./255.,247./255.,1.);emission=vec4(0.);return;}
  sampleWetGround(P,V,normalize(N),tw,c,reflectedGlow,rough);
 }}
 // Bounded motivated visual light from each actual animated source effect, not global tint.''')
s=ch(s,'const ground=terrain(instances),shared=program(GVS,GFS),','''let terrainWetEnabled=true,wetDebug=false;const wetTex=gl.createTexture();gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,wetTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,window.__wetMaskRaw);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const ground=terrain(instances),shared=program(GVS,GFS),''')
s=ch(s,"'bloomMode','bloomReflected'].map(n=>[n,uniform(shared,n)])","'bloomMode','bloomReflected','wetMaskTex','wetMirrorDepth','wetInvVP','terrainWetEnabled','wetDebug'].map(n=>[n,uniform(shared,n)])")
s=ch(s,'gl.uniformMatrix4fv(gu.reflectionVP,false,rVP);','''gl.uniformMatrix4fv(gu.reflectionVP,false,rVP);
  gl.uniform1f(gu.terrainWetEnabled,terrainWetEnabled?1:0);gl.uniform1f(gu.wetDebug,wetDebug?1:0);gl.uniformMatrix4fv(gu.wetInvVP,false,invert(rVP));gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,refPass?assets[0].tex:reflectDepth);gl.uniform1i(gu.wetMirrorDepth,7);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,wetTex);gl.uniform1i(gu.wetMaskTex,8);''')
s=ch(s,'window.__cityQA={setClimbers:', '''window.__cityQA={setTerrainWet:v=>terrainWetEnabled=!!v,setWetDebug:v=>wetDebug=!!v,wetRead:ref=>{let W=ref?rw:w,H=ref?rh:h,a=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,ref?reflectFB:fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.bindFramebuffer(gl.FRAMEBUFFER,null);let t='';for(let i=0;i<a.length;i+=8192)t+=String.fromCharCode(...a.subarray(i,i+8192));return{w:W,h:H,pixels:btoa(t)}},setClimbers:''')
main=mini(js(s));wet=(P/'wetmask.rg').read_bytes()[::2];assert len(wet)==65536
x=np.frombuffer(wet,np.uint8).reshape(256,256).copy();encoded=np.diff(x,axis=0,prepend=np.zeros((1,256),dtype=np.uint8)).tobytes();assert np.cumsum(np.frombuffer(encoded,np.uint8).reshape(256,256),axis=0,dtype=np.uint8).tobytes()==wet
payload=raw[:plantEnd]+encoded+main;packed=z.ZstdCompressor(level=15).compress(payload);assert z.ZstdDecompressor().decompress(packed)==payload
crc=zlib.crc32(payload);wetcrc=zlib.crc32(wet)
su=ch(su,f'crc32(p)!=={pr["raw_crc"]}'.encode(),f'crc32(p)!=={crc}'.encode())
su=ch(su,b"const source=new TextDecoder().decode(p.subarray(offset));",f"window.__wetMaskRaw=p.slice(offset,offset+{len(wet)});offset+={len(wet)};for(let i=256;i<window.__wetMaskRaw.length;i++)window.__wetMaskRaw[i]=(window.__wetMaskRaw[i]+window.__wetMaskRaw[i-256])&255;if(crc32(window.__wetMaskRaw)!=={wetcrc})throw Error('wet mask integrity');const source=new TextDecoder().decode(p.subarray(offset));".encode())
# Existing R9 runtime/plant envelope preserved; exact offsets and size.
su=ch(su,f".textContent,{pl})".encode(),f".textContent,{len(packed)})".encode())
su=ch(su,f"p.length!=={len(raw)}".encode(),f"p.length!=={len(payload)}".encode())
new=b[:start]+pack(packed)+su
(P/'NeonCityR10.html').write_bytes(new);(P/'runtime.js').write_text(s);(P/'build.json').write_text(json.dumps({'base':base_sha,'candidate':sha(new),'bytes':len(new),'source_assets_exact':[sha(x)for x in assets],'plant_sha':pr['plant_sha'],'wet_sha':sha(wet),'wet_crc':wetcrc,'raw_crc':crc,'wet_raw_bytes':len(wet),'runtime_base_exact':True,'prior_raw_prefix_exact':True},indent=2));print(len(new),sha(new))
