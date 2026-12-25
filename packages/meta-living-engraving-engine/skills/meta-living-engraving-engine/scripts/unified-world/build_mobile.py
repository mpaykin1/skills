"""Assemble prior original assets in one offline 3D scene; no screenshots or music."""
import json,base64,gzip,re,hashlib,io
import numpy as np
from path_binary_mobile import pack
import os
from PIL import Image
from pathlib import Path
import os
P=Path(os.environ.get('FUSION_DIR','.'));root=P.parent;C=Path(os.environ.get('FUSION_CANOPY_DIR',root/'engraving-gpu-plant-light'));T=Path(os.environ.get('FUSION_TITAN_DIR',root/'trellis-titan-forge'));B=Path(os.environ.get('FUSION_BUILDING_DIR',root/'meta-living-engraving-engine-v01/pass-w02d'))
old=(C/'Violet-Root-Canopy.html').read_text();forest=json.loads(re.search(r'const DATA=(\[\{.*?\}\]);\n',old).group(1))
ALPH=''.join(chr(i) for i in range(33,127) if chr(i) not in ['"',chr(92),'<'])
assert len(ALPH)==91
def b91(b):
 v=0;n=0;out=[]
 for x in b:
  v|=x<<n;n+=8
  if n>13:
   q=v&8191
   if q>88:v>>=13;n-=13
   else:q=v&16383;v>>=14;n-=14
   out.extend([ALPH[q%91],ALPH[q//91]])
 if n:
  out.append(ALPH[v%91])
  if n>7 or v>90:out.append(ALPH[v//91])
 return ''.join(out)
def gz(b):return b91(gzip.compress(b,compresslevel=9,mtime=0))

paths=json.load(open(P/'compact-paths/canopy-paths.json'));rawref=os.environ.get('RAWREF')=='1';enc=lambda records:gz(json.dumps(records,separators=(',',':')).encode()) if rawref else gz(pack(records))
for a in forest:
 if a['kind']!='ground':
  a['path']=enc(paths[a['name']]);del a['b']
def itm(p,mime):b=Path(p).read_bytes();return {'payload':gz(b),'mime':mime,'sha256':hashlib.sha256(b).hexdigest()}
drc=Path(os.environ.get('FUSION_DRACO',root/'abyss-recovery/triage/deps/node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js'))
maps=[itm(T/'packed/albedo.jpg','image/jpeg'),itm(T/'packed/orm.webp','image/webp'),itm(T/'packed/world-normal.jpg','image/jpeg'),itm(T/'packed/emission.webp','image/webp')]
im=Image.open(T/'packed/albedo.jpg').convert('RGB');im.thumbnail((1216,1216),Image.Resampling.LANCZOS);buf=io.BytesIO();im.save(buf,format='WEBP',quality=95,method=6);colour=buf.getvalue();maps[0]={'payload':gz(colour),'mime':'image/webp','sha256':hashlib.sha256(colour).hexdigest(),'original_color_only':True,'dimensions':list(im.size)}
titans=[]
for name in ['mountain-17','rootwood-83','foundry-109']:
 st=json.load(open(T/'packed'/f'{name}-pack.json'));b=(T/'packed'/f'{name}.drc').read_bytes();assert st['dracoHash']==hashlib.sha256(b).hexdigest();titans.append({'name':name,'attr':st['attributes'],'payload':gz(b),'sha256':st['dracoHash']})
# Exact original procedural texture maps from first building GLB; deduplicate by material type/name across 8 houses.
mapsB={}
for f in (P/'assets').glob('*.glb'):
 if '-high' in f.stem:continue
 b=f.read_bytes();n=int.from_bytes(b[12:16],'little');j=json.loads(b[20:20+n]);bin=b[28+n:]
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];d=bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
  if im['name'] in mapsB:assert mapsB[im['name']]['sha256']==hashlib.sha256(d).hexdigest()
  else:mapsB[im['name']]={'payload':gz(d),'mime':'image/png','sha256':hashlib.sha256(d).hexdigest(),'rawOriginal':d}
js=(Path(__file__).parent/'unified-web.js').read_text();src=(C/'canopy-web.js').read_text();haze=src[src.index('const haze='):src.index('function init(entries)')].replace('function decode(entry)','function decodeForest(entry)').replace('fflate.gunzipSync(Uint8Array.from(atob(entry.b),c=>c.charCodeAt(0)))','gun(entry.b)').replace('d*.043','d*.018').replace('d*.046','d*.018').replace('uniform float grain;','uniform float grain;uniform float terrainFlag;').replace('void main(){\n vec3 n=normalize(vn);','float soilNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}\nvoid main(){\n vec3 n=normalize(vn);').replace('float g=mix(1.,.80+.20*b,grain);','float g=mix(1.,.80+.20*b,grain); if(terrainFlag>.5){float soilVariation=.50*soilNoise(vp*.39)+.31*soilNoise(vp*1.55)+.19*soilNoise(vp*5.9);g=.50+soilVariation*.92; }').replace('vec3 obj=base*(g*(.19+diff+inspected*.89))+rim*vec3(.035,.02,.10)*(diff+.05);','vec3 obj=base*(g*(.19+diff+inspected*.89))+rim*vec3(.035,.02,.10)*(diff+.05); if(terrainFlag>.5){float slope=1.-abs(n.y);float micro=soilNoise(vp*13.2)-.5;obj+=vec3(.092,.063,.084)*g*(.47+slope*.85)+vec3(.025,.019,.027)*micro; }').replace('inspected:{value:0}},side','inspected:{value:0},terrainFlag:{value:kind==="ground"?1:0}},side')
layout=json.load(open('world-layout-overgrown.json'))
env=json.load(open('environment-final/environment.json'))
forest=[a for a in forest if a['kind']!='ground']
for g in env['groups']:
 a={'name':g['name'],'kind':g['kind'],'v':len(g['p'])//3,'t':len(g['i'])//3,'world':True,'path':enc(env['path_records'][g['name']])};forest.append(a)
g=env['terrain'];p=np.asarray(g['p'],dtype='<f4');i=np.asarray(g['i'],dtype='<u4');bits=p.reshape(-1,3).T.copy().view('<u4');delta=bits.copy();delta[:,1:]=bits[:,1:]^bits[:,:-1];ids=i.astype(np.int64);di=np.diff(ids,prepend=0);assert np.max(np.abs(di))<=32767;packed=delta.tobytes()+di.astype('<i2').tobytes();assert np.array_equal(np.bitwise_xor.accumulate(delta,axis=1).T.copy().view('<f4').ravel(),p);assert np.array_equal(np.cumsum(di).astype('<u4'),i)
forest.append({'name':g['name'],'kind':'ground','v':len(p)//3,'t':len(i)//3,'world':True,'b':gz(packed)})
for k in list(mapsB):
 if k.endswith('metal-rough'):del mapsB[k];continue
 b=mapsB[k].pop('rawOriginal');im=Image.open(io.BytesIO(b)).convert('RGB');buf=io.BytesIO();im.save(buf,format='WEBP',lossless=True,quality=100,method=4);w=buf.getvalue()
 if not rawref and len(gz(w))<len(mapsB[k]['payload']) and np.array_equal(np.asarray(Image.open(io.BytesIO(w)).convert('RGB')),np.asarray(im)):
  mapsB[k]={'payload':gz(w),'mime':'image/webp','sha256':hashlib.sha256(w).hexdigest(),'source_decoded_sha256':hashlib.sha256(im.tobytes()).hexdigest()}

html='<!doctype html><html lang="ru"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Violet Titan World</title><style>*{margin:0}html,body{width:100%;height:100%;background:#140a32;overflow:hidden}canvas{display:block;width:100%;height:100%;touch-action:none}</style><canvas></canvas><script>'+ Path(os.environ.get('FUSION_FFLATE',root/'night-results-25-lite/fflate-0.8.2.js')).read_text()+'\nconst alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>c!==String.fromCharCode(34)&&c!==String.fromCharCode(92)&&c!==String.fromCharCode(60)).join(String());function from64(s){let v=-1,b=0,n=0,a=[];for(let c of s){let x=alphabet.indexOf(c);if(x<0)throw Error(String(91));if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;do{a.push(b&255);b>>=8;n-=8}while(n>7);v=-1}}if(v>=0)a.push((b|v<<n)&255);return Uint8Array.from(a)}const gun=s=>fflate.gunzipSync(from64(s));function globalScript(s){let a=document.createElement("script");a.text=new TextDecoder().decode(gun(s));document.head.appendChild(a)}\nglobalScript("'+gz((B/'vendor.js').read_bytes())+'");globalScript("'+gz(drc.read_bytes())+'");\n'+(B/'skills/meta-living-engraving-engine/runtime/building-forge.js').read_text()+'\n'+(B/'skills/meta-living-engraving-engine/runtime/architecture-expansion.js').read_text()+'\nconst DATA='+json.dumps(forest,separators=(',',':'))+';\nconst CFG='+json.dumps({'maps':maps,'titans':titans,'buildMaps':mapsB,'layout':layout,'environment':{k:env[k] for k in ['stats','phase','bumps','treepads']}},separators=(',',':'))+';\n'+(js.replace('unpackPaths(gun(e.path))','JSON.parse(new TextDecoder().decode(gun(e.path)))') if rawref else js).replace('/*CANOPY_SHARED*/',haze+'\n'+(Path(__file__).parent/'canopy-path-decode.js').read_text().replace('d.getFloat64(i,true);i+=8','d.getFloat32(i,true);i+=4'))+'</script></html>'
(P/'mobile-trial/Violet-Titan-Mobile-Candidate.html').write_text(html);print('HTML bytes',len(html.encode()),'build maps',len(mapsB),'forest',len(forest),'titans',len(titans),hashlib.sha256(html.encode()).hexdigest())
