# Набор «Туманный лес» из NightForest_v9 владельца: отдельные деревья, валуны и крепость из его сцены → один GLB (потом gltfpack)
import json,struct,sys,numpy as np
SRC=sys.argv[1]; OUT=sys.argv[2]
b=open(SRC,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+L]); BIN=b[20+L+8:]
acc=J['accessors']; bv=J['bufferViews']
CT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8,5122:np.int16,5120:np.int8}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def get(i):
    a=acc[i]; n=a['count']*NC[a['type']]; v=bv[a['bufferView']]
    arr=np.frombuffer(BIN,dtype=CT[a['componentType']],count=n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).copy()
    arr=arr.reshape(a['count'],NC[a['type']]) if NC[a['type']]>1 else arr
    if a.get('normalized') and arr.dtype!=np.float32: arr=arr.astype(np.float32)/np.iinfo(arr.dtype).max
    return arr
def mesh(k):
    p=J['meshes'][k]['primitives'][0]; d={n:get(a) for n,a in p['attributes'].items()}; d['idx']=get(p['indices']).reshape(-1,3); return d
def comps(m):
    idx=m['idx']; P=m['POSITION']; key=np.round(P*1e3).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
    par=np.arange(inv.max()+1)
    def f(x):
        r=x
        while par[r]!=r: r=par[r]
        while par[x]!=r: par[x],x=r,par[x]
        return r
    for a,c,d in inv[idx]: ra=f(a); par[f(c)]=ra; par[f(d)]=ra
    return np.array([f(inv[t[0]]) for t in idx])
def sub(m,tris):
    idx=m['idx'][tris]; u,inv=np.unique(idx.ravel(),return_inverse=True)
    col=m.get('COLOR_0'); col=col[u][:,:3] if col is not None else np.full((len(u),3),.55,np.float32)
    return dict(P=m['POSITION'][u].astype(np.float32),N=m['NORMAL'][u].astype(np.float32),C=col.astype(np.float32),I=inv.reshape(-1,3).astype(np.uint32))
def cat(parts):
    o=dict(P=[],N=[],C=[],I=[]); base=0
    for p in parts: o['P'].append(p['P']);o['N'].append(p['N']);o['C'].append(p['C']);o['I'].append(p['I']+base); base+=len(p['P'])
    return {k:np.concatenate(v) for k,v in o.items()}
def plain(k,grey=.5):
    p=J['meshes'][k]['primitives'][0]; P=get(p['attributes']['POSITION']); N=get(p['attributes']['NORMAL']); I=get(p['indices']).reshape(-1,3).astype(np.uint32)
    C=get(p['attributes']['COLOR_0'])[:,:3] if 'COLOR_0' in p['attributes'] else np.full((len(P),3),grey,np.float32)
    return dict(P=P,N=N,C=C.astype(np.float32),I=I)
out={}
# --- крепость: всё из «Weathered stone and fortress» дальше z<-47.5, кроме валунов (63 треуг.), + арки окон, ворота, контрфорсы, кладка
fm=mesh(1); fr=comps(fm); u,c=np.unique(fr,return_counts=True); cnt=dict(zip(u,c))
cz=np.array([fm['POSITION'][fm['idx'][fr==q].ravel()][:,2].max() for q in u]); czd=dict(zip(u,cz))
keep=[q for q in u if czd[q]<-47.5 and cnt[q]!=63]
kp=sub(fm,np.isin(fr,keep)); extra=[plain(k,.32 if 'recess' in J['meshes'][k]['name'] else .58) for k in range(6,28)]
K=cat([kp]+extra); c0=np.array([(K['P'][:,0].min()+K['P'][:,0].max())/2,0,(K['P'][:,2].min()+K['P'][:,2].max())/2]); K['P']=K['P']-c0; out['keep']=K
# --- валуны: 63-треугольные камни у тропы, 8 разных по форме
rocks=[q for q in u if cnt[q]==63 and czd[q]>-44]; sizes=[]
for q in rocks:
    s=sub(fm,fr==q); d=s['P'].max(0)-s['P'].min(0); sizes.append((d.max(),q,s))
sizes.sort(key=lambda x:-x[0]); pick=sizes[:40:5]
for n,(_,q,s) in enumerate(pick):
    mn=s['P'].min(0); mx=s['P'].max(0); s['P']=s['P']-np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2]); out['rock%d'%n]=s
# --- деревья: ствол = высокий узкий кусок у земли; ветви и корни — к ближайшему стволу по нижней точке
tm=mesh(2); tr=comps(tm); u2=np.unique(tr); info={}
for q in u2:
    p=tm['POSITION'][np.unique(tm['idx'][tr==q].ravel())]; info[q]=(p.min(0),p.max(0),p[np.argmin(p[:,1])])
trunks=[q for q in u2 if info[q][0][1]<2.6 and info[q][1][1]-info[q][0][1]>5 and max(info[q][1][0]-info[q][0][0],info[q][1][2]-info[q][0][2])<3.5]
base={q:info[q][2] for q in trunks}; own={q:[q] for q in trunks}
for q in u2:
    if q in base: continue
    lo=info[q][2]; d=[(np.hypot(lo[0]-base[t][0],lo[2]-base[t][2]),t) for t in trunks]; dd,t=min(d)
    if dd<7: own[t].append(q)
trees=sorted(trunks,key=lambda t:-len(own[t]))
for n,t in enumerate(trees[:10]):
    s=sub(tm,np.isin(tr,own[t])); b0=base[t]; s['P']=s['P']-np.array([b0[0],s['P'][:,1].min(),b0[2]]); out['tree%d'%n]=s; print('tree',n,len(own[t]),len(s['I']),np.round(s['P'].max(0)-s['P'].min(0),1))
print({k:len(v['I']) for k,v in out.items()})
ONLY=sys.argv[3] if len(sys.argv)>3 else ''
out={k:v for k,v in out.items() if not ONLY or any(k.startswith(x) for x in ONLY.split(','))}
out.pop('tree9',None)
# --- запись GLB: по мешу на часть, имя = ключ
bufs=[];views=[];accs=[];meshes=[];nodes=[];off=0
def add(arr,target,typ,ct,mm=False):
    global off
    arr=np.ascontiguousarray(arr.astype(np.float32 if ct==5126 else np.uint32)); raw=arr.tobytes(); pad=(-len(raw))%4; views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw),**({'target':target} if target else {})}); bufs.append(raw+b'\0'*pad); off+=len(raw)+pad
    a={'bufferView':len(views)-1,'componentType':ct,'count':len(arr),'type':typ}
    if mm: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
    accs.append(a); return len(accs)-1
for k,v in out.items():
    pa=add(v['P'],34962,'VEC3',5126,True); na=add(v['N']/np.maximum(1e-6,np.linalg.norm(v['N'],axis=1,keepdims=True)),34962,'VEC3',5126); ca=add(v['C'],34962,'VEC3',5126); ia=add(v['I'].ravel(),34963,'SCALAR',5125)
    meshes.append({'name':k,'primitives':[{'attributes':{'POSITION':pa,'NORMAL':na,'COLOR_0':ca},'indices':ia,'material':len(meshes)}]}); nodes.append({'name':k,'mesh':len(meshes)-1,'translation':[0.0,0,0]})
blob=b''.join(bufs)
G={'asset':{'version':'2.0','generator':'nf_kit'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':k} for k in out],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
js=json.dumps(G).encode(); js+=b' '*((-len(js))%4)
o=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob
open(OUT,'wb').write(o); print(OUT,len(o))
