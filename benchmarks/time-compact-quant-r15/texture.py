from pathlib import Path
from PIL import Image
import io,numpy as np,struct,json,hashlib,sys
P=Path.cwd();src=P/'quant-only';dst=P/'candidate';sha=lambda b:hashlib.sha256(b).hexdigest();receipts=[];reuse={}
for p in sorted(src.glob('*.glb')):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];out=bytearray();rr=[];replace={}
 for k,im in enumerate(j['images']):
  view=j['bufferViews'][im['bufferView']];s=view['byteOffset'];l=view['byteLength'];old=raw[s:s+l];x=np.array(Image.open(io.BytesIO(old)).convert('RGBA'));z=old;role=['color','ORM','normal','specular'][k]
  if k==0:
   o=io.BytesIO();Image.fromarray(x[:,:,:3],'RGB').save(o,format='WEBP',quality=96,method=6);z=o.getvalue()
   im['mimeType']='image/webp';tx=j['textures'][0];assert tx.pop('source')==0;tx['extensions']={'EXT_texture_webp':{'source':0}}
  elif k in [1,2]:
   key=sha(old)
   if key in reuse:z=reuse[key]
   else:
    y=x.copy();y[:,:,:3]=np.minimum(255,(x[:,:,:3].astype(np.uint16)+1)//2*2).astype(np.uint8);o=io.BytesIO();Image.fromarray(y,'RGBA').save(o,format='WEBP',lossless=True,quality=100,method=6,exact=True);z=o.getvalue();assert np.array_equal(np.array(Image.open(io.BytesIO(z)).convert('RGBA')),y);reuse[key]=z
  y=np.array(Image.open(io.BytesIO(z)).convert('RGBA'));d=x.astype(np.int16)-y.astype(np.int16);assert x.shape==y.shape and np.array_equal(x[:,:,3],y[:,:,3]);e=float(np.mean(d.astype(np.float64)**2));r={'image':k,'role':role,'originalSHA':sha(old),'candidateSHA':sha(z),'before':l,'after':len(z),'PSNR_RGBA':None if e==0 else float(20*np.log10(255/np.sqrt(e))),'max':int(np.abs(d).max()),'MAE':float(np.abs(d).mean()),'alphaExact':True}
  if k in [1,2]:assert r['max']<=1
  if k==2:
   a=x[:,:,:3].astype(np.float64)/127.5-1;v=y[:,:,:3].astype(np.float64)/127.5-1;cos=np.sum(a*v,2)/np.maximum(np.linalg.norm(a,axis=2)*np.linalg.norm(v,axis=2),1e-9);ang=np.degrees(np.arccos(np.clip(cos,-1,1)));r['normal_max_deg']=float(ang.max());r['normal_p99_deg']=float(np.percentile(ang,99));assert ang.max()<1.5
  replace[im['bufferView']]=z;rr.append(r);print(p.name,r,flush=True)
  if k==1:(P/'shared.webp').write_bytes(z)
 for i,v in enumerate(j['bufferViews']):
  while len(out)%4:out.append(0)
  old=raw[v['byteOffset']:v['byteOffset']+v['byteLength']];new=replace.get(i,old);v['byteOffset']=len(out);v['byteLength']=len(new);out.extend(new)
 while len(out)%4:out.append(0)
 j['buffers']=[{'byteLength':len(out)}];jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4);bb=b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(out))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(out),0x004e4942)+out
 (dst/p.name).write_bytes(bb);receipts.append({'name':p.name,'beforeSHA':sha(b),'afterSHA':sha(bb),'images':rr})
(P/'texture-receipt.json').write_text(json.dumps(receipts,indent=2))
