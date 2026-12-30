import gzip,time,json,subprocess,hashlib,statistics,pathlib,os
root=pathlib.Path.cwd().parent
fixtures=[root/'violet-hero-source/viewer.js',root/'titan-multilegged/viewer.js',root/'time-engine-gauntlet/source-kit/maps/steel-normal.png']
out=pathlib.Path('/tmp/meta-blood-atlas');r=[]
for p in fixtures:
 data=p.read_bytes()
 for level in (6,9):
  s={'fixture':p.relative_to(root).as_posix(),'sha':hashlib.sha256(data).hexdigest(),'input':len(data),'level':level,'blood':[],'python':[]}
  for turn in range(3):
   for kind in (('blood','python') if turn%2==0 else ('python','blood')):
    if kind=='blood':
     q=subprocess.run(['./atlas',str(p),str(out/'out.gz'),str(level),'3'],check=True,capture_output=True,text=True)
     packed=(out/'out.gz').read_bytes();assert gzip.decompress(packed)==data
     vals=[list(map(int,line.split())) for line in q.stdout.splitlines() if line.strip()]
     for i,enc,dec,size in vals[1:]:s['blood'].append(dict(enc_ms=enc/1e6,dec_ms=dec/1e6,size=size))
    else:
     for i in range(3):
      t=time.perf_counter_ns();packed=gzip.compress(data,compresslevel=level,mtime=0);mid=time.perf_counter_ns();raw=gzip.decompress(packed);end=time.perf_counter_ns();assert raw==data
      if i:s['python'].append(dict(enc_ms=(mid-t)/1e6,dec_ms=(end-mid)/1e6,size=len(packed)))
  for kind in ('blood','python'):s[kind+'_median']={k:statistics.median(x[k] for x in s[kind]) for k in ('enc_ms','dec_ms','size')}
  print(s['fixture'],level,s['blood_median'],s['python_median'],flush=True)
  r.append(s);pathlib.Path('receipt.json').write_text(json.dumps(r,indent=2))
