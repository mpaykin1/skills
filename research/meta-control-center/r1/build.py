"""Lossless compact standalone HTML. Public template defaults to a labeled demo."""
import argparse,base64,gzip,hashlib,json
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(path):return json.loads(Path(path).read_text())
def main():
 p=argparse.ArgumentParser();p.add_argument('--seed');p.add_argument('--graph');p.add_argument('--registry');p.add_argument('--preview');p.add_argument('--output',default='Control1.html');a=p.parse_args();d=Path(__file__).resolve().parent
 seed=read(a.seed) if a.seed else {'schema':'meta-control-seed/1','capturedAt':'2027-01-02T00:00:00Z','source':'Демонстрационный шаблон — искусственный тест, не пользовательский проект','projects':[{'id':'demo','name':'Пример проекта','priority':1,'status':'active','goal':'Проверить рабочий интерфейс','summary':'Синтетический пример. Реальных выполненных работ нет.','artifacts':[],'skills':[]}]}
 graph=read(a.graph) if a.graph else {'schema':'meta-skill-graph/1','nodes':[],'edges':[],'codeGraph':{'nodes':[],'edges':[]},'stats':{'skills':0,'referenceEdges':0,'localModuleEdges':0,'files':0,'unparsed':0,'unresolvedOrExternal':0}}
 registry=read(a.registry) if a.registry else {'plugins':[]}
 preview=read(a.preview) if a.preview else None
 raw=json.dumps({'seed':seed,'graph':graph,'registry':registry,'preview':preview},ensure_ascii=False,separators=(',',':')).encode()
 packed=gzip.compress(raw,compresslevel=9,mtime=0);assert gzip.decompress(packed)==raw
 b64=base64.b64encode(packed).decode();meta={'packedSHA':sha(packed),'rawSHA':sha(raw),'rawBytes':len(raw)}
 html=(d/'ui.html').read_text();core=(d/'core.mjs').read_text().replace('export ','');ui=(d/'ui.js').read_text().replace('__PACK_META__',json.dumps(meta,separators=(',',':')))
 for k,v in [('__CSS__',(d/'ui.css').read_text()),('__CORE__',core),('__UI__',ui),('__DECODER__',(d/'sync-decoder.js').read_text()),('__PACK__',b64)]:assert html.count(k)==1;html=html.replace(k,v)
 html+='\n<!-- fflate decoder license:\n'+(d/'FFLATE-LICENSE.txt').read_text()+'\n-->'
 out=Path(a.output);out.write_text(html);r={'sourcePayloadBytes':len(raw),'packedPayloadBytes':len(packed),'base64Chars':len(b64),'htmlBytes':out.stat().st_size,'sha256':sha(out.read_bytes()),**meta,'lossless':True}
 out.with_suffix('.build.json').write_text(json.dumps(r,indent=2));print(r)
if __name__=='__main__':main()
