"""Portable single-file launcher. Only authorized standalone input files; validates exact bytes."""
import argparse,base64,hashlib,json
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def build(winter,krieger,expected_winter,expected_krieger,menu,launcher):
    data={}
    for key,p,expected in [('winter',winter,expected_winter),('krieger',krieger,expected_krieger)]:
        raw=p.read_bytes()
        if sha(raw)!=expected:raise ValueError('Unexpected input '+key)
        data[key]={'name':p.name,'sha':expected,'bytes':len(raw),'base64':base64.b64encode(raw).decode()}
        assert sha(base64.b64decode(data[key]['base64']))==expected
    code=menu.read_text()+'<script type="application/json" id="payload">'+json.dumps(data,separators=(',',':'),ensure_ascii=False)+'</script><script>'+launcher.read_text()+'</script></body></html>'
    raw=code.encode()
    if len(raw)>=5*1024*1024:raise ValueError('Above mobile file limit')
    return raw
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--winter',type=Path,required=True);a.add_argument('--krieger',type=Path,required=True);a.add_argument('--winter-sha',required=True);a.add_argument('--krieger-sha',required=True);a.add_argument('--out',type=Path,required=True);p=a.parse_args();root=Path(__file__).resolve().parent
    b=build(p.winter,p.krieger,p.winter_sha,p.krieger_sha,root/'menu-prefix.html',root/'portable-launch.js');p.out.write_bytes(b);print(p.out.name,len(b),sha(b))
