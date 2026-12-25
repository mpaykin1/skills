"""Build exact rollback-derived bark variants; no previous object/terrain geometry altered."""
import json,re,gzip,base64,hashlib,os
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
glsl=Path('bark.glsl').read_text();mask=Path('contact-mask.bin').read_bytes();proof=json.load(open('contact-mask-proof.json'))
def build(mobile,full=False):
 s=Path('mobile-rollback.html' if mobile else 'master-rollback.html').read_text();enc=b91 if mobile else lambda b:base64.b64encode(b).decode()
 # exact existing compact geometry generated in the same order. Additional per-vertex attribute only for woody material.
 s=s.replace('function rebuildForest(records){\n const p=[],ind=[],','function rebuildForest(records,wantBark=false,bscale=1){\n const p=[],ind=[],bark=[],')
 s=s.replace('let base=p.length/3;\n  for(let j=0;j<points.length;j++)','let base=p.length/3,arc=0,seed=Math.sin(phase*13.177+points[0][0]*2.017+points[0][1]*.413),ox=seed*4.1,oy=Math.cos(seed*4.17)*3.3,oz=Math.sin(seed*7.9)*3.9;\n  for(let j=0;j<points.length;j++)')
 s=s.replace('let q=points[j],r=rs[j],t=unit','let q=points[j],r=rs[j];if(j)arc+=Math.sqrt(dot(sub(q,points[j-1]),sub(q,points[j-1])))*bscale;let t=unit')
 s=s.replace('p.push(round(a[0]),round(a[1]),round(a[2]));}}','p.push(round(a[0]),round(a[1]),round(a[2]));if(wantBark)bark.push((rr*Math.cos(theta)*bscale+ox),(rr*Math.sin(theta)*bscale+oy),(arc+oz));}}')
 s=s.replace('return {p,ind}\n}', 'return {p,ind,bark}\n}',1)
 s=s.replace('rebuildForest(unpackPaths(gun(e.path)))','rebuildForest(unpackPaths(gun(e.path)),e.kind===\'wood\',e.world?1:2.13)')
 s=s.replace('return {p,ind:new Uint32Array(q.ind)}}','return {p,ind:new Uint32Array(q.ind),bark:q.bark}}')
 rt="""const BARK_FULL_FLOAT=%s; const barkStats={vertices:0,bytes:0,maxError:0,woodMeshes:0,packed:!BARK_FULL_FLOAT};
function barkAttribute(g,a){if(a.length!==g.attributes.position.count*3)throw Error('bark vertex mapping');let b=BARK_FULL_FLOAT?new Float32Array(a.length):new Int16Array(a.length);for(let i=0;i<a.length;i++){let scale=i%%3===2?256:1024,v=BARK_FULL_FLOAT?a[i]:Math.round(a[i]*scale);if(!BARK_FULL_FLOAT&&(v<-32768||v>32767))throw Error('bark coordinate overflow');b[i]=v;barkStats.maxError=Math.max(barkStats.maxError,Math.abs((BARK_FULL_FLOAT?b[i]:b[i]/scale)-a[i]))}g.setAttribute('barkCoord',new T.BufferAttribute(b,3));barkStats.vertices+=g.attributes.position.count;barkStats.bytes+=b.byteLength;barkStats.woodMeshes++;}
const barkGLSL=%s;
mats.wood.uniforms.barkEnabled={value:1};
mats.wood.vertexShader='attribute vec3 barkCoord;varying vec3 barkP;\\n'+mats.wood.vertexShader.replace('vec3 q=position;','barkP=barkCoord'+(BARK_FULL_FLOAT?'': '/vec3(1024.,1024.,256.)')+';vec3 q=position;');
mats.wood.fragmentShader=mats.wood.fragmentShader.replace('void main(){\\n vec3 n=normalize(vn);',barkGLSL+'\\nvoid main(){\\n vec3 n=normalize(vn);');
mats.wood.fragmentShader=mats.wood.fragmentShader.replace('float diff=max(0.,dot(n,L))*.24+max(0.,dot(n,R))*.26;','vec3 barkCol,barkN;float barkR,barkAO;barkResponse(barkP,n,barkCol,barkN,barkR,barkAO);n=normalize(mix(n,barkN,barkEnabled));float diff=max(0.,dot(n,L))*.24+max(0.,dot(n,R))*.26;');
mats.wood.fragmentShader=mats.wood.fragmentShader.replace('vec3 c=inspected>.5?obj:hazeColor(cameraPosition,vp,obj);','vec3 eye=normalize(cameraPosition-vp);vec3 h1=normalize(L+eye),h2=normalize(R+eye);float shine=(pow(max(0.,dot(n,h1)),mix(15.,72.,1.-barkR))*.15+pow(max(0.,dot(n,h2)),mix(14.,68.,1.-barkR))*.21)*(1.-barkR)*(.3+.7*(1.-barkAO));vec3 barkLit=barkCol*(.25+diff*1.3+inspected*.85)+shine*vec3(.31,.24,.48)+rim*vec3(.058,.035,.105)*(diff+.05);obj=mix(obj,barkLit,barkEnabled);vec3 c=inspected>.5?obj:hazeColor(cameraPosition,vp,obj);');
"""%('true' if full else 'false',json.dumps(glsl))
 assert 'const forestMeshes=[], assets=[]' in s;s=s.replace('const forestMeshes=[], assets=[]',rt+'\nconst forestMeshes=[], assets=[]',1)
 s=s.replace('let m=new T.Mesh(far,mats[e.kind]);m.name=e.name;','if(e.kind===\'wood\')barkAttribute(high,d.bark);let m=new T.Mesh(far,mats[e.kind]);m.name=e.name;')
 s=s.replace('let rp=[],ri=[];for(let path of TC.roots){let base=rp.length/3;','let rp=[],ri=[],rb=[];for(let path of TC.roots){let base=rp.length/3,arc=0,ox=Math.sin(path[0][0]*2.01+path[0][1]*.43)*4.1,oy=Math.cos(ox*1.83)*3.3,oz=Math.sin(ox*2.7)*3.9;')
 s=s.replace('let [x,y,z,r]=path[j],a=','let [x,y,z,r]=path[j];if(j)arc+=Math.hypot(x-path[j-1][0],y-path[j-1][1],z-path[j-1][2]);let a=')
 s=s.replace(',-y+w*(u.z*Math.cos(t)+v.z*Math.sin(t)))}}',',-y+w*(u.z*Math.cos(t)+v.z*Math.sin(t)));rb.push(w*Math.cos(t)+ox,w*Math.sin(t)+oy,arc+oz)}}')
 s=s.replace("let rm=new T.Mesh(geometry(new Float32Array(rp),new Uint32Array(ri),'wood'),mats.wood);","let rg=geometry(new Float32Array(rp),new Uint32Array(ri),'wood');barkAttribute(rg,rb);let rm=new T.Mesh(rg,mats.wood);")
 # exact 1-channel stored attenuation from real root and stone projection, RGBA upload for WebGL mobile portability.
 c='const barkMaskBytes=gun('+json.dumps(enc(gzip.compress(mask,compresslevel=9,mtime=0)))+');const contactRGBA=new Uint8Array(barkMaskBytes.length*4);for(let i=0;i<barkMaskBytes.length;i++){contactRGBA[i*4]=contactRGBA[i*4+1]=contactRGBA[i*4+2]=barkMaskBytes[i];contactRGBA[i*4+3]=255;}const contactTex=new T.DataTexture(contactRGBA,288,324,T.RGBAFormat);contactTex.minFilter=contactTex.magFilter=T.LinearFilter;contactTex.wrapS=contactTex.wrapT=T.ClampToEdgeWrapping;contactTex.needsUpdate=true;\n'
 s=s.replace('const chunks=[],CF=TC.conforming',c+'const chunks=[],CF=TC.conforming')
 s=s.replace("let mat=mats.ground.clone();mat.fragmentShader=", "let mat=mats.ground.clone();mat.uniforms.contactTex={value:contactTex};mat.uniforms.contactEnabled={value:1};mat.fragmentShader='uniform sampler2D contactTex;uniform float contactEnabled;\\n'+mat.fragmentShader;mat.fragmentShader=")
 x="obj+=vec3(.037,.033,.039)*(1.-abs(n.y))*(.25+silt)+vec3(.007,.005,.008)*(fleck-.3);"
 assert x in s;s=s.replace(x,x+"float contact=texture2D(contactTex,vec2((vp.x+49.)/98.,(-vp.z+25.)/110.)).r;obj*=mix(1.,contact,contactEnabled*.83);float wet=smoothstep(.58,.82,soilNoise(vp*vec3(.84,.55,.84)+vec3(7.,3.,4.)))*(1.-.5*abs(n.y));vec3 soilHalf=normalize(vec3(-.18,.54,-1.)+normalize(cameraPosition-vp));float sheen=pow(max(0.,dot(n,soilHalf)),20.)*wet;obj+=contactEnabled*sheen*contact*vec3(.023,.020,.035);")
 # only instrumentation, no visible HUD/menu.
 s=s.replace('D.terrainSource=TC.stats;', 'D.terrainSource=TC.stats;D.barkStats=barkStats;D.contactStats='+json.dumps(proof,separators=(',',':'))+';D.barkControl=v=>{mats.wood.uniforms.barkEnabled.value=v?1:0;for(let c of chunks)c.mat.uniforms.contactEnabled.value=v?1:0;draw(phase)};')
 assert 'barkAttribute(rg,rb);' in s and s.count('barkResponse(barkP')==1 and 'contactTex,vec2' in s
 name='Violet-Titan-Bark-N'+('-Float-Reference' if full else '-Mobile' if mobile else '')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
build(False);build(True);build(True,True)
