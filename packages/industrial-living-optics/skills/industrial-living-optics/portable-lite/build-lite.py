"""Lossless, lazy local HTML bundle builder; source payloads stay private."""
import argparse,base64,gzip,hashlib,json
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def build(winter,krieger,expected_winter,expected_krieger,root):
    meta={};chunks=[]
    for k,f,e in [('winter',winter,expected_winter),('krieger',krieger,expected_krieger)]:
        raw=f.read_bytes()
        if sha(raw)!=e:raise ValueError('Unexpected input SHA '+k)
        z=gzip.compress(raw,compresslevel=9,mtime=0)
        assert gzip.decompress(z)==raw
        meta[k]={'name':f.name,'sha':e,'bytes':len(raw),'compressedBytes':len(z)}
        chunks.append('<script type="application/octet-stream" id="payload-'+k+'">'+base64.b64encode(z).decode()+'</script>')
    head=(root/'menu-prefix.html').read_text()
    vendor=(root/'fflate-0.8.2.js').read_text()
    notice=(root/'FFLATE-LICENSE.txt').read_text()
    assert '</script' not in vendor.lower()
    html=head+'<script type="application/json" id="manifest">'+json.dumps(meta,separators=(',',':'))+'</script>'+''.join(chunks)+'<script>/* fflate 0.8.2 — '+notice.replace('*/','* /')+' */\n'+vendor+'</script><script>'+(root/'portable-launch-lite.js').read_text()+'</script></body></html>'
    raw=html.encode()
    if len(raw)>5*1024*1024:raise ValueError('Too large for mobile file delivery')
    return raw
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--winter',type=Path,required=True);a.add_argument('--krieger',type=Path,required=True);a.add_argument('--winter-sha',required=True);a.add_argument('--krieger-sha',required=True);a.add_argument('--out',type=Path,required=True);v=a.parse_args()
    b=build(v.winter,v.krieger,v.winter_sha,v.krieger_sha,Path(__file__).resolve().parent);v.out.write_bytes(b);print(v.out.name,len(b),sha(b))
