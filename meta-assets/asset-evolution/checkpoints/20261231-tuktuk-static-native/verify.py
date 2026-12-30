from lossless import read,vd,idd,sha
import ctypes as C,json,pathlib,copy
P=pathlib.Path.cwd();r={}
for name in ['IndianHouse','IndianShop','TukTuk']:
 j,b,d=read(P/(name+'.glb'));k,c,e=read(P/(name+'-Lossless.glb'));assert j['asset']==k['asset'];count=0;total=0
 for i,(v,w) in enumerate(zip(j['bufferViews'],k['bufferViews'])):
  raw=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];ext=w.get('extensions',{}).get('EXT_meshopt_compression')
  if ext:
   buf=c[ext['byteOffset']:ext['byteOffset']+ext['byteLength']];dst=C.create_string_buffer(w['byteLength']);fn=idd if ext['mode']=='INDICES' else vd
   assert fn(dst,ext['count'],ext['byteStride'],buf,len(buf))==0;test=dst.raw
  else:test=c[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']]
  assert raw==test,(name,i);count+=1;total+=len(raw)
 for key in j:
  if key not in ['bufferViews','buffers','extensionsUsed','extensionsRequired']:assert j[key]==k[key],(name,key)
 tris=sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives'])
 r[name]={'masterSha':sha(d),'compactSha':sha(e),'masterBytes':len(d),'compactBytes':len(e),'allViews':count,'exactBytes':total,'triangles':tris,'animations':len(j.get('animations',[])),'source':j['asset']['extras'],'exactOriginalMetadata':True}
print(json.dumps(r,indent=2));(P/'verify-receipt.json').write_text(json.dumps(r,indent=2))
