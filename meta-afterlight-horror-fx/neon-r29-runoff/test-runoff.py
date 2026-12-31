import numpy as np
rng=np.random.default_rng(72);n=65536;streak,rust,moss,mask=rng.random((4,n));height=rng.uniform(0,40,n);base=rng.random((n,3));mask[:4096]=0
def sm(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def lv(i,a,m,b):
 z=np.clip((i-a)/(b-a),0,1);q=(m-a)/(b-a);return .5*np.where(z<q,z/q,1+(z-q)/(1-q))
a=lv(streak,.12,.37,.83);b=lv(streak,.32,.62,.92);c=lv(rust,.08,.48,.95);d=lv(moss,.09,.45,.94)
rim=sm(.16,.38,a)*(1-sm(.53,.81,a))*mask*(.66+.34*c);dark=sm(.21,.72,b)*mask;low=(1-sm(1,8,height))*(1-.60*d)*mask;chalk=rim*(.60+.40*low);support=np.maximum(chalk,dark);new=(base+(base*.43+np.array([.14,.125,.104])-base)*(chalk*.76)[:,None])*(1-dark*.61)[:,None]
assert np.array_equal(base[support==0],new[support==0]);assert np.isfinite(new).all() and new.min()>=0 and new.max()<=1;print('PASS',n,int(np.count_nonzero(support)))
