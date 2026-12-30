import json, struct, glob,numpy as np
from PIL import Image
from io import BytesIO
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
p=glob.glob('source/dark*')[0]; b=open(p,'rb').read();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bin=b[28+n:]
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];dim={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bin,dtype=typ,count=a['count']*dim,offset=off).reshape(-1,dim)
P,N,U,I=map(arr,range(4));v=j['bufferViews'][j['images'][1]['bufferView']];im=Image.open(BytesIO(bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');print('imagesize',im.size);im.thumbnail((1000,1000));im.save('texture.jpg')
tex=np.array(im);colors=tex[np.minimum((U[:,1]%1*tex.shape[0]).astype(int),tex.shape[0]-1), np.minimum((U[:,0]%1*tex.shape[1]).astype(int),tex.shape[1]-1)].astype(float)/255
fig,axs=plt.subplots(1,3,figsize=(14,6))
for ax,x,y,d,sign in [(axs[0],0,1,2,1),(axs[1],0,1,2,-1),(axs[2],2,1,0,1)]:
 q=np.argsort(P[:,d]*sign);ax.scatter(P[q,x],P[q,y],c=colors[q],s=.8,alpha=1);ax.set_aspect('equal');ax.set_xticks(np.arange(-.5,.55,.05));ax.set_yticks(np.arange(0,.91,.05));ax.grid(alpha=.3);ax.tick_params(labelsize=7);ax.set_title(str((x,y,d,sign)))
fig.tight_layout();fig.savefig('source-projections.jpg',dpi=125)
print('verts',len(P),'tris',len(I)//3)
for low in np.arange(0,.9,.05):
 a=P[(P[:,1]>=low)&(P[:,1]<low+.05)]
 if len(a): print(round(low,3),len(a),np.round(np.percentile(a[:,0],[0,10,25,50,75,90,100]),3),np.round(np.percentile(a[:,2],[0,10,50,90,100]),3))
