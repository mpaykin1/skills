import hashlib,json,pathlib
r=pathlib.Path('.');out=[]
for i in range(9):
 a=r/f'exact-{i}.png';b=r/f'hair-exact-{i}.png'
 av=a.read_bytes();bv=b.read_bytes()
 assert av==bv,(a,b)
 out.append({'i':i,'sha256':hashlib.sha256(av).hexdigest(),'byteExact':True})
(r/'exact-native-frames.json').write_text(json.dumps({'sameFramePairs':len(out),'frames':out},indent=2))
print('9/9 exact rendered PNG pairs')
