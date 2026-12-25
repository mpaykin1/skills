import json,re,gzip,base64,hashlib,numpy as np
from pathlib import Path
def b91(b):
 a=''.join(chr(i) for i in range(33,127) if chr(i) not in ['"',chr(92),'<']);v=n=0;o=[]
 for x in b:
  v|=x<<n;n+=8
  if n>13:
   q=v&8191
   if q>88:v>>=13;n-=13
   else:q=v&16383;v>>=14;n-=14
   o.extend([a[q%91],a[q//91]])
 if n:
  o.append(a[v%91])
  if n>7 or v>90:o.append(a[v//91])
 return ''.join(o)
q=json.load(open('seed-9041/terrain-config.json'));g=q['grid'];h=np.rint(np.array(q['height_samples'])*1e5).astype('<i4').reshape(g['NY']*g['N']+1,g['NX']*g['N']+1);d=h.copy();d[1:,1:]=h[1:,1:]-h[:-1,1:]-h[1:,:-1]+h[:-1,:-1];d[0,1:]=h[0,1:]-h[0,:-1];d[1:,0]=h[1:,0]-h[:-1,0];assert np.array_equal(np.cumsum(np.cumsum(d.astype('int64'),axis=0),axis=1),h)
rt=Path('terrain-runtime.js').read_text()
for mobile in [False,True]:
 p=Path('mobile-rollback.html' if mobile else 'master-rollback.html');s=p.read_text();m=re.search(r'const DATA=(\[\{.*?\}\]);\n',s);forest=json.loads(m.group(1));s=s[:m.start(1)]+json.dumps([a for a in forest if a['kind']!='ground'],separators=(',',':'))+s[m.end(1):];m=re.search(r'const CFG=(\{.*?\});\n',s);cfg=json.loads(m.group(1));tc={k:q[k] for k in ['grid','high_index','low_index','rocks','rock_shapes','litter','roots','stats']}
 # rounding only instance descriptors, not terrain or previously approved meshes
 def roundall(x):return {k:roundall(v) for k,v in x.items()} if isinstance(x,dict) else [roundall(v) for v in x] if isinstance(x,list) else round(x,5) if isinstance(x,float) else x
 tc=roundall(tc);tc['grid']=q['grid'];tc['conforming']=json.load(open('conforming.json'));tc['height']=(b91 if mobile else lambda b:base64.b64encode(b).decode())(gzip.compress(d.tobytes(),compresslevel=9,mtime=0));height=tc.pop('height');enc=(b91 if mobile else lambda b:base64.b64encode(b).decode());cfg['terrainM']={'height':height,'desc':enc(gzip.compress(json.dumps(tc,separators=(',',':')).encode(),compresslevel=9,mtime=0))};s=s[:m.start(1)]+json.dumps(cfg,separators=(',',':'))+s[m.end(1):]
 a=s.index('function ground(x,z){');b=s.index('function roadx(y)',a);s=s[:a]+rt+'\nfunction ground(x,z){return terrainSurface(x,-z)}\n'+s[b:]
 a=s.index('let verts=[],indices=[];for(let j=0;j<260;');b=s.index('let roadGeo=',a);s=s[:a]+'''let verts=[],indices=[];for(let j=0;j<440;j++){let y=-21+j*.2,x=roadx(y),w=1.62+.26*Math.sin(y*.29)+.19*Math.sin(y*1.8)+.14*Math.sin(y*3.73);for(let i=0;i<11;i++){let a=x+(i/5-1)*w+([0,10].includes(i)?.20*Math.sin(y*1.7+i*1.2)+.08*Math.sin(y*4.7):0);verts.push(a,ground(a,-y)+.045+.009*Math.sin(y*4+i),-y)}}for(let j=0;j<439;j++)for(let i=0;i<10;i++){let a=j*11+i;indices.push(a,a+1,a+12,a,a+12,a+11)}
'''+s[b:]
 s=s.replace('setLOD();let nearest','setLOD();terrainLOD();let nearest').replace('engravingWorld=(modelMatrix*vec4(transformed,1.)).xyz;','vec4 eg=vec4(transformed,1.);\\n#ifdef USE_INSTANCING\\n eg=instanceMatrix*eg;\\n#endif\\n engravingWorld=(modelMatrix*eg).xyz;')
 s=s.replace('0x514747,roughness:.94','0x494047,roughness:.94').replace('float rut=.42+.43*r1+.20*r2+.12*r3;','float rut=.34+.48*r1+.22*r2+.14*r3;')
 # new low-ground route markers, original tour phase unchanged
 s=s.replace('scene.add(road);allPick.push(road);','road.visible=false;').replace('road.visible=true;','road.visible=false;').replace("road.visible=id==='terrain';", 'road.visible=false;')
 s=s.replace('D.tour=TOUR.map', 'TOUR.push([[1.7,-7,2.0],[-3.7,3.4,.25],29]);TOUR.push([[2,-4,12],[-.5,9,0],29]);D.tour=TOUR.map')
 name='Violet-Titan-Terrain-M'+('-Mobile' if mobile else '')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
