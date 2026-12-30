"""Independent NumPy Float32 old-state reference for source FFWaveSolverCS.usf.
Old-state boundary velocity eliminates the mutable-source GPU race.
Upstream CPU FFWaveGrid.cpp is a separate in-place algorithm.
"""
import numpy as np,json
from pathlib import Path
N=128;DT=np.float32(1/64);K=np.float32((2.4/.25)**2);D=np.float32(.995)
def simulate(events,ticks):
 h=np.zeros((N,N),np.float32);v=h.copy();out={0:(h.copy(),v.copy())};metrics=[]
 samples=np.clip(np.arange(N),1,N-2);Y,X=np.mgrid[0:N,0:N]
 for t in range(1,max(ticks)+1):
  hn=h[np.ix_(samples,samples)].copy();vn=v[np.ix_(samples,samples)]*D
  lap=h[1:-1,2:]+h[1:-1,:-2]+h[2:,1:-1]+h[:-2,1:-1]-np.float32(4)*h[1:-1,1:-1]
  vn[1:-1,1:-1]=(v[1:-1,1:-1]+lap*K*DT)*D
  hn[1:-1,1:-1]=h[1:-1,1:-1]+vn[1:-1,1:-1]*DT
  if t in events:
   x,z,strength,r=events[t];dist=np.sqrt((X[1:-1,1:-1]-x)**2+(Y[1:-1,1:-1]-z)**2).astype(np.float32)
   valid=dist<=r;hn[1:-1,1:-1][valid]+=np.float32(strength)*np.cos(dist[valid]/np.float32(r)*np.float32(np.pi/2))
  hn[1:-1,1:-1]=np.clip(hn[1:-1,1:-1],-5,5)
  h,v=hn,vn
  E=.5*(np.sum(v.astype(float)**2)+float(K)*(np.sum(np.diff(h.astype(float),axis=0)**2)+np.sum(np.diff(h.astype(float),axis=1)**2)))
  metrics.append({'tick':t,'energy':float(E),'peakHeight':float(np.max(abs(h))),'peakVelocity':float(np.max(abs(v))),'clampedCells':int(np.count_nonzero(abs(h)==5))})
  if t in ticks:out[t]=(h.copy(),v.copy())
 assert np.isfinite(h).all() and np.isfinite(v).all()
 return out,metrics
if __name__=='__main__':
 p=Path(__file__).parent;events={1:(64,64,.23,4),32:(3,70,-.09,3)};a,r=simulate(events,[0,1,8,32,64,128,256,512,1024,2048])
 old=[]
 for t in [1,8,32,64,128,256]:
  q=np.fromfile(p/'cpu-shim'/f'original-{t}.bin','<f4').reshape(2,N,N);h,v=a[t];old.append({'ticks':t,'old_finite':bool(np.isfinite(q).all()),'old_peak_height':float(abs(q[0]).max()),'old_peak_velocity':float(abs(q[1]).max()),'old_clamped_cells':int(np.count_nonzero(abs(q[0])==5)),'difference_height':float(abs(q[0]-h).max())})
 summary={'source_cpu_native_vs_new_reference':old,'adapted_metrics':[r[i-1]for i in [1,8,32,64,128,256,512,1024,2048]],'adapted_peak_all_height':max(x['peakHeight']for x in r),'adapted_peak_all_velocity':max(x['peakVelocity']for x in r),'adapted_total_clamped':sum(x['clampedCells']for x in r),'energy_peak_after_last_event':max(x['energy']for x in r[31:]),'energy_end':r[-1]['energy'],'cfl':float(DT*np.sqrt(K))}
 (p/'reference-receipt.json').write_text(json.dumps(summary,indent=2));print(json.dumps(summary,indent=2))
