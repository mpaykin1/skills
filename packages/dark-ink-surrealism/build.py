from pathlib import Path
import argparse,base64,gzip,json,re
root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--scene',type=Path,default=root/'src/scene.mjs')
parser.add_argument('--output',type=Path,default=root/'demo.html')
parser.add_argument('--extract',action='store_true')
args=parser.parse_args()
html=(root/'reference.html').read_text(encoding='utf-8')
m=re.search(r'(<script type="text/plain" id="payload">)(.*?)(</script>)',html,re.S)
assert m,'reference payload missing'
payload=json.loads(gzip.decompress(base64.b64decode(m[2])))
if args.extract:
 out=root/'reference-source';out.mkdir(exist_ok=True)
 for key,value in payload.items():
  path=out/(key+('.json' if key=='mourner-topology' else '.mjs'))
  if not path.exists():path.write_text(value,encoding='utf-8')
 print(out)
else:
 payload['entry']=(root/'src/generate_mourner.js').read_text(encoding='utf-8')+'\n'+args.scene.read_text(encoding='utf-8')
 packed=base64.b64encode(gzip.compress(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)).decode()
 result=html[:m.start(2)]+packed+html[m.end(2):]
 args.output.write_text(result,encoding='utf-8')
 print(args.output,args.output.stat().st_size)
