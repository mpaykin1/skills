import numpy as np
for role in ['limestone','rail-crown']:
 a=np.fromfile('private/'+role+'-normal.rgba',np.uint8).reshape(768,768,4)[:,:,:3].astype(float)/127.5-1
 a[:,:,:2]*=.78;a/=np.linalg.norm(a,axis=-1,keepdims=True)
 for l in range(2,6):
  f=2**l;r=np.clip(np.linalg.norm(a.reshape(768//f,f,768//f,f,3).mean((1,3)),axis=-1),1e-10,1)
  z=np.zeros_like(r);m=r<1-1e-12;rr=r[m];z[m]=np.minimum(.5*(1-rr*rr)/(3*rr-rr**3),.04)
  z.astype('<f4').tofile('private/'+role+'-variance-L'+str(l)+'.f32')
