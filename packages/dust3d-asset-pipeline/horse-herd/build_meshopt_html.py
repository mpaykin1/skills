"""Build offline herd v3 with Meshoptimizer decoder and lossless gzip clip payload."""
import argparse, base64, gzip, json, pathlib, re

def build(v2,packed,decoder,license_text):
    assert 'meshoptimizer 0.25' in decoder and 'decodeVertexBuffer' in decoder
    assert '</script' not in decoder.lower()
    src=re.search(r'^const SOURCE=(.*);$',v2,re.M); rig=re.search(r'^const RIG_SOURCE=(.*);$',v2,re.M)
    assert src and rig
    old=json.loads(src[1]); new=json.loads(packed)
    assert old.keys()==new.keys() and all(old[k]['sha']==new[k]['sha'] for k in old)
    rig64=base64.b64encode(gzip.compress(rig[1].encode(),mtime=0)).decode()
    html=v2.replace('Dust3D — Лесной табун','Dust3D — Лесной табун v3',1)
    html=html.replace("'use strict';",'/*\n'+license_text.replace('*/','* /')+'\n*/\n'+decoder+'\n(async function(){\n\'use strict\';\nawait MeshoptDecoder.ready;\nif(!MeshoptDecoder.supported)throw Error("Meshoptimizer requires WebAssembly");',1)
    html=html.replace(src[0],'const SOURCE='+packed+';')
    html=html.replace(rig[0],"const RIG_SOURCE=JSON.parse(await new Response(new Blob([dec('"+rig64+"',Uint8Array)]).stream().pipeThrough(new DecompressionStream('gzip'))).text());")
    before="let M={};for(let [key,src] of Object.entries(SOURCE)){let q=dec(src.v,Int16Array),v=new Float32Array(q.length);for(let j=0;j<q.length;j++)v[j]=q[j]/32760*(j%3===2?-1:1);let ix=dec(src.i,Uint16Array);for(let j=0;j<ix.length;j+=3){let a=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=a}M[key]=mesh(v,ix)}"
    after="let M={};for(let [key,src] of Object.entries(SOURCE)){let q=new Int16Array(src.n*4),ix=new Uint16Array(src.count);MeshoptDecoder.decodeVertexBuffer(new Uint8Array(q.buffer),src.n,8,dec(src.v,Uint8Array));MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ix.buffer),src.count,2,dec(src.i,Uint8Array));let v=new Float32Array(src.n*3);for(let j=0;j<src.n;j++){v[j*3]=q[j*4]/32760;v[j*3+1]=q[j*4+1]/32760;v[j*3+2]=-q[j*4+2]/32760;}for(let j=0;j<ix.length;j+=3){let a=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=a}M[key]=mesh(v,ix)}"
    assert before in html
    html=html.replace(before,after,1).replace('get rigHash(){return RIG_SOURCE.sha256}', 'get rigHash(){return RIG_SOURCE.sha256},get meshCodec(){return "meshoptimizer 0.25.0"}')
    html=html.replace('</script></body></html>', "\n})().catch(e=>{console.error(e);let a=document.querySelector('#err');a.style.display='grid';a.textContent='Ошибка запуска 3D: '+e.message;});\n</script></body></html>")
    return html
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('v2',type=pathlib.Path);p.add_argument('packed',type=pathlib.Path);p.add_argument('decoder',type=pathlib.Path);p.add_argument('license',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();assert not a.out.exists();a.out.write_text(build(a.v2.read_text(),a.packed.read_text(),a.decoder.read_text(),a.license.read_text()),encoding='utf-8')