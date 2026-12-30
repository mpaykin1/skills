exec(open('experiment.py').read().split("print('old'")[0])
hist={};prev=(0,0);refs=[];coords=[];rr=[];ww=[];idx=[]
for i,row in enumerate(a):
 k,ax,ay,bx,by,r,w=map(int,row);j=hist.get((ax,ay));ref=i-j if j is not None else 0;refs.append(ref)
 if not ref:coords.extend([ax-prev[0],ay-prev[1]])
 coords.extend([bx-ax,by-ay]);hist[(bx,by)]=i;prev=(bx,by);rr.append(r);ww.append(w);idx.append(k)
def predR(i):return rr[i-refs[i]] if refs[i] else rr[i-1] if i else 0
def predW(i):return 28507 if idx[i] else min(32767,round((.36+rr[i]/1024*.45)*32767))
def plane(v):return planes(zz(np.array(v,dtype=np.int32)))
for name,vals in [('radiusPrev',[r-(rr[i-1] if i else 0) for i,r in enumerate(rr)]),('radiusRef',[r-predR(i) for i,r in enumerate(rr)]),('weightPhys',[w-predW(i) for i,w in enumerate(ww)]),('weightRef',[w-(ww[i-refs[i]] if refs[i] else predW(i)) for i,w in enumerate(ww)]),('weightHybrid',[w-min(predW(i),ww[i-refs[i]]) if refs[i] else w-predW(i) for i,w in enumerate(ww)])]:
 print(name,size(plane(vals)))
