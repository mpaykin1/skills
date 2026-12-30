from pathlib import Path as P
import tempfile, subprocess,time,statistics,hashlib,json,io,struct,zlib
from PIL import Image
base=P(__file__).resolve().parent; root=base.parent
sources=sorted((root/'time-engine-gauntlet/source-kit/maps').glob('*.png'))+[root/'violet-hero-source/titan-texture.png']
sha=lambda b:hashlib.sha256(b).hexdigest()
result={'status':'RUNNING','blood':'0.0.28 / pkg/image pinned c3b7430d145ebedb7248e0b92a86780d14c8c211','libpng':'1.6.48','pillow':Image.__version__,'rows':[]}
def dump(): (base/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
def parse_binary(binary,src,expect,count,skip=2):
 q=subprocess.run([str(base/binary),str(src),str(expect),str(count)],capture_output=True,text=True,timeout=30)
 if q.returncode:raise RuntimeError((binary,src.name,q.returncode,q.stdout[-400:],q.stderr[-400:]))
 rows=[list(map(int,x.split())) for x in q.stdout.splitlines() if len(x.split())==5 and all(s.isdigit() for s in x.split())]
 assert len(rows)==count,(binary,rows,q.stdout)
 assert all(row[4]==expect.stat().st_size for row in rows)
 return rows[skip:]
def negative(binary,src,expect):
 a=subprocess.run([str(base/binary),str(src),str(expect),'1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=15)
 return a.returncode!=0
with tempfile.TemporaryDirectory(prefix='blood-native-png-full-') as td:
 tmp=P(td);exp=tmp/'expect.raw';bad=tmp/'bad.png';wrong=tmp/'wrong.raw'
 for p in sources:
  data=p.read_bytes();im=Image.open(io.BytesIO(data));mode=im.mode;wh=im.size;expect=im.convert('RGBA').tobytes();exp.write_bytes(expect)
  samples={k:[] for k in ['blood','libpng','pillow']}
  for batch in range(4):
   for method in (['blood','libpng','pillow'] if batch%2==0 else ['pillow','libpng','blood']):
    if method=='pillow':
     for i in range(12):
      t=time.perf_counter_ns();actual=Image.open(io.BytesIO(data)).convert('RGBA').tobytes();e=time.perf_counter_ns()
      assert actual==expect
      if i>=2:samples[method].append((e-t)/1e6)
    else:
     for row in parse_binary('atlaspng' if method=='blood' else 'libpng-bench',p,exp,12):
      assert tuple(row[2:4])==wh
      samples[method].append(row[1]/1e6)
  # Find first IDAT CRC and flip only CRC; compressed stream unchanged.
  off=8
  while data[off+4:off+8]!=b'IDAT':off+=12+struct.unpack_from('>I',data,off)[0]
  n=struct.unpack_from('>I',data,off)[0];ci=off+8+n;corrupt=bytearray(data);corrupt[ci]^=1
  variants={'bad_idat_crc':bytes(corrupt),'truncated_idat':data[:ci-2],'oversize_ihdr':None}
  over=bytearray(data);struct.pack_into('>I',over,16,65535);struct.pack_into('>I',over,20,65535);struct.pack_into('>I',over,29,zlib.crc32(over[12:29])&0xffffffff);variants['oversize_ihdr']=bytes(over)
  rejects={}
  for name,payload in variants.items():
   bad.write_bytes(payload);rejects[name]=negative('atlaspng',bad,exp)
  wrong.write_bytes(bytes([expect[0]^1])+expect[1:]);rejects['wrong_rgba']=negative('atlaspng',p,wrong)
  med={k:statistics.median(v) for k,v in samples.items()}
  r={'source':str(p.relative_to(root)),'sourceSHA':sha(data),'mode':mode,'size':wh,'encodedBytes':len(data),'rgbaSHA':sha(expect),'rgbaBytes':len(expect),'mediansMs':med,'speedupVsLibpng':med['libpng']/med['blood'],'speedupVsPillow':med['pillow']/med['blood'],'negatives':rejects,'samplesMs':samples,'sourceUnchanged':sha(p.read_bytes())==sha(data)}
  result['rows'].append(r);dump();print(p.name,med,r['speedupVsLibpng'],rejects,flush=True)
 result['status']='SCOPED_PASS' if all(all(r['negatives'].values()) and r['sourceUnchanged'] for r in result['rows']) else 'HOLD'
 result['count']=len(result['rows']);result['rgbaBytes']=sum(r['rgbaBytes'] for r in result['rows']);result['medianSpeedupLibpng']=statistics.median(r['speedupVsLibpng'] for r in result['rows']);result['medianSpeedupPillow']=statistics.median(r['speedupVsPillow'] for r in result['rows']);dump();print(result['status'],result['medianSpeedupLibpng'],result['medianSpeedupPillow'],flush=True)
