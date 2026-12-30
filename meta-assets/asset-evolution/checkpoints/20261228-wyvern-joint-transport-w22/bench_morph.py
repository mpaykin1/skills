from pathlib import Path
import os
import numpy as np,zstandard as z,zlib,json,time,struct,hashlib
R=Path(os.environ['WYVERN_RECOVERY_ROOT'])/'w16/recipes'
Z=lambda data,l=19:z.ZstdCompressor(level=l).compress(data)
names=['Ironback','Needlewing','Crownback','Reedclaw'];out=[]
def flag(x):return np.packbits(np.asarray(x,dtype=np.uint8).ravel(),bitorder='little').tobytes()
def varints(v):
 out=bytearray()
 for x in v:
  x=int(x)
  while x>127:out.append((x&127)|128);x>>=7
  out.append(x)
 return bytes(out)
for n in names:
 old=(R/f'{n}.morph16-map.zst').read_bytes();spec=json.loads(zlib.decompress((R/f'{n}.morph16.deflate').read_bytes()));raw=z.ZstdDecompressor().decompress(old);N=spec['count'];p=spec['fallbackMapLength'];pre=raw[:p];a=np.frombuffer(raw[p:p+N*36],np.uint8).reshape(N,36);hi=raw[p+N*36:];active=(a!=0).any(1);b=a[active];nz=b!=0
 rows=[];data={}
 def test(k,x,level=19):
  t=time.time();pck=Z(x,level);rows.append({'key':k,'raw':len(x),'zstd':len(pck),'sec':time.time()-t});data[k]=x;print(n,k,len(pck),round(time.time()-t,2),flush=True)
 test('original-22',raw,22)
 test('row_mask',pre+flag(active)+b.tobytes()+hi)
 test('row_mask22',pre+flag(active)+b.tobytes()+hi,22)
 # active 36-bit nonzero mask packed independently of actual byte values
 mask5=np.packbits(nz,axis=1,bitorder='little');vals=b[nz]
 test('rows_sparse5',pre+flag(active)+mask5.tobytes()+vals.tobytes()+hi)
 test('rows_sparse5_22',pre+flag(active)+mask5.tobytes()+vals.tobytes()+hi,22)
 test('rows_sparse5_transpose',pre+flag(active)+mask5.T.copy().tobytes()+vals.tobytes()+hi)
 test('rows_sparsebits',pre+flag(active)+flag(nz)+vals.tobytes()+hi)
 # independent high flag and nonzero symbol 7-bit; zero low value allowed when hi flag
 test('rows_sparse5_flag_split',pre+flag(active)+mask5.tobytes()+flag(vals>=128)+(vals&127).tobytes()+hi)
 # regroup nonzero values by field across active rows; keep masks
 test('rows_sparse_field',pre+flag(active)+flag(nz.T)+b.T[b.T!=0].tobytes()+hi)
 # block-wise sparse row masks + values, allowing local entropy correlation
 for block in (16,64,256,1024):
  q=[]
  for start in range(0,len(b),block):
   bb=b[start:start+block];nn=bb!=0;q.append(flag(nn)+bb[nn].tobytes())
  test('block_sparse'+str(block),pre+flag(active)+b''.join(q)+hi)
 # bitplane each 36-channel row mask rank and symbols; 3-lane grouping 12 fields
 for gr in (3,6,12,18):
  q=[]
  for j in range(0,36,gr):
   bb=b[:,j:j+gr];nn=bb!=0;q.append(flag(nn)+bb[nn].tobytes())
  test('group_sparse'+str(gr),pre+flag(active)+b''.join(q)+hi)
 # active row runs: same row mask information with variable unsigned gap counts
 ids=np.where(active)[0];g=np.diff(np.r_[-1,ids]);test('row_gap_active',pre+varints(g-1)+b.tobytes()+hi)
 # active zero row removed, high flag split without coding per-row mask
 test('row_mask_flag_split',pre+flag(active)+flag(b>=128)+(b&127).tobytes()+hi)
 best=min(rows,key=lambda x:x['zstd']);out.append({'name':n,'old':len(old),'N':N,'activeRows':int(active.sum()),'nonzero':int(nz.sum()),'high':len(hi),'fallback':p,'best':best,'rows':rows});Path(__file__).with_name('morph-bench.json').write_text(json.dumps(out,indent=2));print('BEST',n,best,'old',len(old),'active',int(active.sum()),flush=True)
