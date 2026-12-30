import random,json
from pack import encode,decode,ALPHABET
r=random.Random(19717);sizes=list(range(257))+[511,512,1023,1024,4095,8191]
for n in sizes:
 d=r.randbytes(n);s=encode(d);assert decode(s)==d;assert set(s)<=set(ALPHABET)
for v in range(256):
 for n in [1,2,3,9]:
  d=bytes([v])*n;assert decode(encode(d))==d
print('Python roundtrips',len(sizes)+1024)
open('fuzz-proof.json','w').write(json.dumps({'seed':19717,'randomSizes':len(sizes),'constantByteTails':1024,'roundtrips':len(sizes)+1024,'alphabetLength':len(ALPHABET)}))
