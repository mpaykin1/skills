"""Reversible whole-world script transport. Future passes edit expanded authoring source, then re-pack."""
from analyze_X import *
from pathlib import Path
import sys
KEYS=['DATA','CFG','W_MOTION','W_HERO','W_GROUND','W_BOUNDS','VSTATIC_DEPTH'];COMP={'W_MOTION','W_GROUND','W_BOUNDS','VSTATIC_DEPTH'}
J=json.JSONDecoder()
def expand(s):
 a=s.index('const X_BAG={');i=a+len('const X_BAG={');vals={}
 while True:
  k,j=J.raw_decode(s,i);assert k in KEYS and s[j]==':';i=j+1
  marker='JSON.parse(new TextDecoder().decode(gun('
  if s.startswith(marker,i):
   z,j=J.raw_decode(s,i+len(marker));assert s[j:j+3]==')))';i=j+3;v=json.loads(gun(z))
  else:v,i=J.raw_decode(s,i)
  vals[k]=v
  if s[i]=='}':i+=1;break
  assert s[i]==',';i+=1
 assert list(vals)==KEYS and s[i:i+len(';\nglobalScript(')]==';\nglobalScript('
 z,j=J.raw_decode(s,i+len(';\nglobalScript('));assert s[j:j+2]==');';code=gun(z).decode()
 for k,v in vals.items():
  marker='const '+k+'=X_BAG.'+k+';\n';assert code.count(marker)==1;code=code.replace(marker,'const '+k+'='+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n',1)
 return s[:a]+code+s[s.rindex('</script>'):]
def compact(s):
 a=s.index('const DATA=');b=s.rindex('</script>');code=s[a:b];bag={}
 for k in KEYS:
  v,m=obj(code,k);raw=json.dumps(v,ensure_ascii=False,separators=(',',':')).encode();bag[k]='JSON.parse(new TextDecoder().decode(gun('+json.dumps(pack(raw))+')))'if k in COMP else raw.decode();code=code[:m.start()]+'const '+k+'=X_BAG.'+k+';\n'+code[m.end():]
 return s[:a]+'const X_BAG={'+','.join(json.dumps(k)+':'+v for k,v in bag.items())+'};\nglobalScript('+json.dumps(pack(code.encode()))+');\n'+s[b:]
if __name__=='__main__':
 mode=sys.argv[1];src=Path(sys.argv[2]);dest=Path(sys.argv[3]);s=src.read_text();r=expand(s)if mode=='expand' else compact(s);assert mode in ['expand','compact'];dest.write_text(r);print(mode,src.stat().st_size,'->',dest.stat().st_size,sha(r.encode()))
