from pathlib import Path
import re,json,zlib,numpy as np,zstandard as z,hashlib,subprocess
P=Path(__file__).resolve().parent;B=P.parent/'neon-city-r8-bloom';R=P.parent/'time-bridge-r1/r4-source';b=(P/'base.html').read_bytes();sha=lambda a:hashlib.sha256(a).hexdigest()
base_sha=sha(b);assert base_sha=='cd8f99d6849953a2d4f4f43655b5065f6fc4708f92cd8a836798d613b67021d8'
m=json.loads((R/'r4/world-manifest.json').read_text());meta={k:m[k] for k in ['assets','layout','streetProps','road','bridge','componentRuns','footPads','events','windowAnchors']}
flag=b'<script id="exact-sourcepack" type="application/octet-stream">';start=b.index(flag)+len(flag);end=b.index(b'</script>',start);su=b[end:];pl=int(re.search(rb"unpack125\(document\.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);alpha=bytes(k for k in range(128) if k not in(0,13,60));lookup={v:i for i,v in enumerate(alpha)}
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
orig=(B/'runtime.js').read_text();decoder=(R/'vendor/meshopt_decoder.mjs').read_text().replace('export { MeshoptDecoder };','');vfx=re.sub(r'(?m)^export\s+','',(R/'r4/industrial-vfx.mjs').read_text());street=(R/'r4/approved-street-bundle-minimal.js').read_text()
def js(runtime):return street+'\nconst ASSET_PAYLOAD='+json.dumps(meta,separators=(',',':'))+';for(let i=0;i<ASSET_PAYLOAD.assets.length;i++)ASSET_PAYLOAD.assets[i].bytes=window.__sourceRawRegions[i];\n'+decoder+'\n'+vfx+'\n(function(){\n'+runtime+'\n})();'
es='/tmp/a02-r19-boot/runtime/node_modules/@esbuild/linux-x64/bin/esbuild';mini=lambda s:subprocess.run([es,'--minify','--target=es2020'],input=s.encode(),capture_output=True,check=True).stdout
assert mini(js(orig))==raw[o:],'R8 runtime mismatch'
def ch(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
s=ch(orig,'for(let plan of plans){','for(let plan of plans){const signStart=V.length;')
s=ch(s,'stats.push({id:plan.id,word:plan.word,','let signLo=[Infinity,Infinity,Infinity],signHi=[-Infinity,-Infinity,-Infinity];for(let a=signStart;a<V.length;a+=3)for(let k=0;k<3;k++){signLo[k]=Math.min(signLo[k],V[a+k]);signHi[k]=Math.max(signHi[k],V[a+k]);}stats.push({bounds:[signLo,signHi],id:plan.id,word:plan.word,')
s=ch(s,'window.__cityQA={setBloom:', 'window.__cityQA={triangle:(h)=>{let ins=instances.find(x=>x.d.name===h.instance);if(!ins)return null;let P=ins.world,I=ins.asset.I;return [0,1,2].map(i=>Array.from(P.subarray(3*I[3*h.triangle+i],3*I[3*h.triangle+i]+3)));},setBloom:')
plantMeta=json.loads((P/'plants-conformed.json').read_text());plantBytes=(P/'plants-conformed.bin').read_bytes();assert sha(plantBytes)==plantMeta['bufferSHA']
keys=['i','name','species','seed','root','origin','normal','right']
plantData={'texture':plantMeta['texture'],'plants':[]}
for q in plantMeta['plants']:
 bq={k:q[k] for k in keys}
 for k in ['mid','far']:bq[k]={z:q[k][z] for z in ['vertices','triangles','bounds','vertexOffset','indexOffset']}
 plantData['plants'].append(bq)
renderer=(P/'climber-renderer.js').read_text()
s=ch(s,'async function startWorld(){',renderer+'\nasync function startWorld(){')
s=ch(s,'const vegetation=makeUrbanVegetation(instances,neon);','const vegetation=makeUrbanVegetation(instances,neon);const climbers=makeFacadeClimbers('+json.dumps(plantData,separators=(',',':'))+','+'window.__climberRaw'+',neon.lights.concat(visibilityNeon.lights.map(l=>({pos:l.pos,r:l.r*.75,color:l.color.map(v=>v*.48)}))));')
s=ch(s,'window.__vegetationDraw[refPass?"reflection":"main"]=vg;','window.__vegetationDraw[refPass?"reflection":"main"]=vg;const cv=climbers.draw(c,time,refPass,intersectsFrustum,neonEnabled);window.__climberDraw=window.__climberDraw||{};window.__climberDraw[refPass?"reflection":"main"]=cv;')
s=ch(s,'window.__cityQA={triangle:', 'window.__cityQA={setClimbers:v=>climberEnabled=!!v,setClimberWind:v=>climberWind=!!v,setClimberReflection:v=>climberReflection=!!v,setClimberLight:v=>climberLight=!!v,climberStats:climbers.stats,climberBytes:climbers.gpuBytes,triangle:')
main=mini(js(s))
recipes=[];plantEncoded=bytearray(plantBytes)
for q in plantData['plants']:
 for k in ['mid','far']:
  l=q[k];start=l['vertexOffset'];n=l['vertices']*24;plantEncoded[start:start+n]=np.frombuffer(plantBytes[start:start+n],np.uint8).reshape(-1,24).T.tobytes();recipes.append([start,n,24,0])
  start=l['indexOffset'];n=l['triangles']*6;a=np.frombuffer(plantBytes[start:start+n],dtype='<u2').copy();a[1:]=a[1:]-a[:-1];a=np.bitwise_xor(a<<1,(a.view('<i2')>>15).view('<u2'));plantEncoded[start:start+n]=a.view('u1').reshape(-1,2).T.tobytes();recipes.append([start,n,2,1])
t=plantData['texture'];start=t['offset'];n=t['width']*t['height']*4;plantEncoded[start:start+n]=np.frombuffer(plantBytes[start:start+n],np.uint8).reshape(-1,4).T.tobytes();recipes.append([start,n,4,0])
payload=b''.join(assets)+plantEncoded+main;packed=z.ZstdCompressor(level=15).compress(payload);assert z.ZstdDecompressor().decompress(packed)==payload
# Release envelope: visible pre-decode boot status, raw and decoded-plant CRC, render readiness, visible failure.
crc=zlib.crc32(payload);pc=zlib.crc32(plantBytes)
restore="""function crc32(a){let c=4294967295;for(let x of a){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?3988292384:0)}return (c^4294967295)>>>0}
function restorePlants(a,recipes){for(let [start,n,l,mode]of recipes){let x=a.slice(start,start+n),count=n/l;for(let i=0;i<count;i++)for(let k=0;k<l;k++)a[start+i*l+k]=x[k*count+i];if(mode){let p=0;for(let i=0;i<count;i++){let at=start+i*2,u=a[at]|a[at+1]<<8;u=(u>>>1)^-(u&1);p=(p+u)&65535;a[at]=p&255;a[at+1]=p>>>8}}}}
"""
su=su.replace(b"try{const p=window.W20decompress",restore.encode()+b"function bootR9(){try{const p=window.W20decompress",1)
su=su.replace(b"throw Error('sourcepack decoded byte count');",f"throw Error('sourcepack decoded byte count');if(crc32(p)!=={crc})throw Error('sourcepack integrity');".encode(),1)
su=su.replace(b"const source=new TextDecoder().decode(p.subarray(offset));",f"window.__climberRaw=p.slice(offset,offset+{len(plantBytes)});offset+={len(plantBytes)};restorePlants(window.__climberRaw,{json.dumps(recipes,separators=(',',':'))});if(crc32(window.__climberRaw)!=={pc})throw Error('climber integrity');const source=new TextDecoder().decode(p.subarray(offset));".encode(),1)
# Close boot function, paint loader and await the actual world render.
su=su.replace(b"+e;}\n</script>",b"+e;}}\nrequestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(bootR9,0)));const bootStart=performance.now();function bootWatch(){const el=document.getElementById('boot');if(window.__cityFrames>0&&!window.__cityFailure){window.__metaBootReady=true;el.remove();return}if(window.__cityFailure||performance.now()-bootStart>120000){el.remove();const er=document.getElementById('error');er.style.display='grid';er.textContent=window.__cityFailure||'World load timed out';return}requestAnimationFrame(bootWatch)}requestAnimationFrame(bootWatch);\n</script>",1)
assert b'bootWatch' in su
b=b[:start].replace(b'<div id="error"></div>',b'<div id="error"></div><div id="boot" style="position:fixed;inset:0;display:grid;place-content:center;text-align:center;background:#080c13;color:#b0d8d6;font:16px system-ui;z-index:20">INDUSTRIAL NOIR<br><span style="font:12px system-ui;color:#8ba6b0">Loading world...</span></div>')+b[start:]
start=b.index(flag)+len(flag)

su=su.replace(str(pl).encode(),str(len(packed)).encode(),1).replace(str(len(raw)).encode(),str(len(payload)).encode(),1)
new=b[:start]+pack(packed)+su;(P/'NeonCityR9.html').write_bytes(new);(P/'runtime.js').write_text(s)
(P/'build.json').write_text(json.dumps({'base':base_sha,'candidate':sha(new),'source_assets_exact':[sha(x) for x in assets],'runtime_base_exact':True,'bytes':len(new),'scope':'WeedsJS three species + 32 conformed facade plants, source R8 exact replay, byteplane binary release envelope','plant_sha':sha(plantBytes),'plant_raw_bytes':len(plantBytes),'plant_crc':pc,'raw_crc':crc,'recipes':len(recipes)},indent=2));print(len(new),sha(new))
