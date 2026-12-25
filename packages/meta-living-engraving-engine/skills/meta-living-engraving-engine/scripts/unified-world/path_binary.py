import struct
def pack(records):
 a=bytearray(struct.pack('<I',len(records)))
 def f(*v):a.extend(struct.pack('<'+'d'*len(v),*v))
 def b(*v):a.extend(struct.pack('<'+'B'*len(v),*v))
 for r in records:
  tag=r[0]
  if tag=='generic':
   _,pts,rs,n,ph,rough=r;b(0,len(pts),n);f(ph,rough);f(*(c for p in pts for c in p));f(*rs)
  elif tag=='branch':
   _,q,z,bend,k,rad,n,ph=r;b(1,k,n);f(*q,*z,*bend,rad,ph)
  elif tag=='vine':
   _,q,L,bx,by,ph,r0=r;b(2);f(*q,L,bx,by,ph,r0)
  elif tag=='weavevine':
   _,q,L,bx,by,ph,r0,pp=r;b(3);f(*q,L,bx,by,ph,r0,pp)
  else:raise ValueError(tag)
 return bytes(a)
