import base64,pathlib,json,hashlib,subprocess
P=pathlib.Path(__file__).resolve().parent;S=P.parent/'grip-school-characters';J=json.loads((S/'manifest.json').read_text());M=[]
def b64(p):return base64.b64encode(p.read_bytes()).decode()
for f in J['files']:
 if not f['local_path'].startswith('lod2/'):continue
 p=S/f['local_path'];assert hashlib.sha256(p.read_bytes()).hexdigest()==f['sha256']
 M.append(dict(name=p.stem.capitalize(),bytes=f['bytes'],vertices=f['vertices'],bones=f['bones'],clips=f['clips'],data=b64(p)))
basis=P/'node_modules/three/examples/jsm/libs/basis';payload=dict(models=M,basisJS=b64(basis/'basis_transcoder.js'),basisWASM=b64(basis/'basis_transcoder.wasm'))
subprocess.run([str(P/'node_modules/@esbuild/linux-x64/bin/esbuild'),str(P/'viewer.js'),'--bundle','--minify','--format=iife','--target=es2020','--legal-comments=inline','--outfile='+str(P/'viewer.bundle.js')],check=True)
licenses='\n\n'.join((S/n).read_text() for n in ('LICENSE-ASSETS.md','CREDITS.md','LICENSE'))+'\n'+(P/'node_modules/three/LICENSE').read_text()+'\n'+(basis/'README.md').read_text()+'\n'+(P/'runtime-NOTICES.txt').read_text()
# Keep full provenance in file, no external dependencies.
out=P.parent/'META-Characters-Mobile-Atlas.html'
out.write_text((P/'template.html').read_text()+'<!--\n'+licenses.replace('--','—')+'\n-->\n<script type="application/json" id="payload">'+json.dumps(payload,separators=(',',':'))+'</script>\n<script>'+ (P/'viewer.bundle.js').read_text().replace('</script','<\\/script')+'</script></body></html>',encoding='utf-8')
print(out,out.stat().st_size)
