from pathlib import Path
import hashlib,sys,re,collections

def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def replace_once(s,a,b):
    assert s.count(a)==1, (a[:80],s.count(a));return s.replace(a,b,1)

def merge(resident,restart):
    assert digest(resident)=='fe7a378906ffa6325d9ab76cfb5ee5d56766752fde5c4818f4cddcd10325de5b'
    assert digest(restart)=='da168ded564e1bccc87eaab271eb33fc20655db68e0333ad038168e471c891e3'
    # Preserve resident's exact original asset payloads and runtime, copy only the three restart substitutions.
    old='function checkpointData(){if(loadingSave||'
    new='let restartPending=false;\nfunction checkpointData(){if(restartPending||loadingSave||'
    assert restart.count(new)==1
    s=replace_once(resident,old,new)
    a=re.search(r'function restartGame\(\)\{.*?location\.reload\(\);\}',resident)[0]
    b=re.search(r'function restartGame\(\)\{.*?location\.reload\(\);\}',restart)[0]
    s=replace_once(s,a,b)
    s=replace_once(s,'Android Consciousness 0.11</title>','Android Consciousness 0.12</title>')
    s=replace_once(s,"window.GAME_VERSION='0.11.0'","window.GAME_VERSION='0.12.0'")
    pattern=r'data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+'
    assert collections.Counter(re.findall(pattern,resident))==collections.Counter(re.findall(pattern,s))
    return s
if __name__=='__main__':
    a,b,o=map(Path,sys.argv[1:]);s=merge(a.read_text(),b.read_text());o.write_text(s);print('sha256',digest(s),'bytes',len(s.encode()))
