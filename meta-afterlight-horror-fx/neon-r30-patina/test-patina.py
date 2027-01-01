"""Independent synthetic scalar safety test. Actual city texture/native proof separate."""
import numpy as np
def sm(a,b,x):
 z=np.clip((x-a)/(b-a),0,1);return z*z*(3-2*z)
def patina(a,b,c,d,w,base):
 island=sm(.39,.68,.57*b+.25*d+.18*(1-c))
 mineral=sm(.22,.42,a)*(1-sm(.56,.80,a))*island*(1-.72*c)*w
 damp=sm(.28,.75,a)*sm(.35,.70,.52*c+.32*d+.16*(1-b))*w
 ox=sm(.28,.74,b)
 residue=np.array([.092,.083,.065])+(np.array([.103,.048,.020])-np.array([.092,.083,.065]))*ox[:,None]
 return (base+(base*.64+residue-base)*(mineral*.85)[:,None])*(1-damp*.42)[:,None],np.maximum(mineral,damp),island
r=np.random.default_rng(8112);a,b,c,d,w=r.uniform(0,1,(5,100000));w[:4096]=0;base=r.uniform(0,1,(100000,3));p,m,island=patina(a,b,c,d,w,base)
assert np.isfinite(p).all() and p.min()>=0 and p.max()<=1
assert np.array_equal(p[m==0],base[m==0])
assert np.any(island==0) and np.any(island>.99) and np.count_nonzero(m)>0
print('100000 fixture samples, bounded and no-support exact')
