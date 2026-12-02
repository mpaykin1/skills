from pathlib import Path
import hashlib,re,collections,sys

def sha(s):return hashlib.sha256(s.encode()).hexdigest()
def one(s,a,b):
    assert s.count(a)==1,(a[:80],s.count(a));return s.replace(a,b,1)
def merge(idle,restart):
    assert sha(idle)=='caa51296c912ec672b34ad708c97bcf418ec3abeba36b6ee3475cce1d5a0120e'
    old='function checkpointData(){if(loadingSave||'
    new='let restartPending=false;\nfunction checkpointData(){if(restartPending||loadingSave||'
    assert restart.count(new)==1
    s=one(idle,old,new)
    pattern=r'function restartGame\(\)\{.*?location\.reload\(\);\}'
    a=re.search(pattern,idle)[0]; b=re.search(pattern,restart)[0]
    assert 'restartPending=true;' in b
    s=one(s,a,b)
    s=one(s,'Android Consciousness 0.12</title>','Android Consciousness 0.13</title>')
    s=one(s,"window.GAME_VERSION='0.12.0'","window.GAME_VERSION='0.13.0'")
    pat=r'data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+'
    assert collections.Counter(re.findall(pat,s))==collections.Counter(re.findall(pat,idle))
    return s
if __name__=='__main__':
    a,b,c=map(Path,sys.argv[1:]);s=merge(a.read_text(),b.read_text());c.write_text(s);print(sha(s),len(s.encode()),'assets',len(re.findall(r'data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+',s)))
