"""Build separate exact reversible QA-only source-path diagnostic. No shader or production edit."""
from pathlib import Path
import hashlib,gzip,base64,difflib,json
P=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest();src=P/'water-optics.mjs';base=P/'SOL-A02-Water-compact.html';old=src.read_text();html=base.read_bytes()
assert sha(html)=='ab32c0968b62fdefeb2539f8de50258a6fc982ae5b3a9f6b42fe3ff639a90556'
assert sha(src.read_bytes())=='c7a0894499223c3e278284ee72637ff1b54e0eed9a9bb9ca86295506c52c4f8c'
mark=" o.userData.reflectionSource=(name,on)=>{"
add="""
   if(name==='lamp-path-split-state')return {mirrorEnabled:!opts.reflectionSources.probe().hidden.includes('lamp'),localEnabled:o.material.uniforms.reflectionLamp.value>.5};
   if(name==='lamp-mirror-diagnostic'){opts.reflectionSources.hideSource('lamp',on);o.userData.invalidate();return;}
   if(name==='lamp-local-diagnostic'){o.material.uniforms.reflectionLamp.value=on?1:0;o.userData.invalidate();return;}"""
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
source=once(old,mark,mark+add);assert once(source,mark+add,mark)==old
patch=''.join(difflib.unified_diff(old.splitlines(True),source.splitlines(True),fromfile='water-optics.mjs',tofile='water-optics.lamp-path-diagnostic.mjs'))
(P/'R18-WATER-R3-LAMP-PATH-DIAGNOSTIC.patch').write_text(patch)
head,pack=html.split(b'const packed="',1);b64,tail=pack.split(b'"',1);bundle=gzip.decompress(base64.b64decode(b64));b=bundle.decode()
bmark="S.userData.reflectionSource=(G,H)=>{"
badd='if(G==="lamp-path-split-state")return{mirrorEnabled:!s.reflectionSources.probe().hidden.includes("lamp"),localEnabled:S.material.uniforms.reflectionLamp.value>.5};if(G==="lamp-mirror-diagnostic"){s.reflectionSources.hideSource("lamp",H);S.userData.invalidate();return}if(G==="lamp-local-diagnostic"){S.material.uniforms.reflectionLamp.value=H?1:0;S.userData.invalidate();return}'
q=once(b,bmark,bmark+badd);rev=once(q,bmark+badd,bmark);assert rev.encode()==bundle
repack=lambda x:head+b'const packed="'+base64.b64encode(gzip.compress(x,compresslevel=9,mtime=0))+b'"'+tail
assert repack(rev.encode())==html
out=P/'SOL-A02-Water-Lamp-Path-Diagnostic-compact.html';out.write_bytes(repack(q.encode()))
# Preserve exact source dispatcher for CPU extraction, no source edit on disk except separate QA file.
start=source.index(mark);end=source.index('\n // Main receiver pass',start);(P/'lamp-path-dispatch-diagnostic.js').write_text(source[start:end]+'\n')
R={'scope':'Single opt-in dispatcher insertion into separate QA copy only. No shader, source map, area weights, geometry, or rendering changes in default state. Exact reverse restores entire R3 HTML. Native not yet run.','original':{'bytes':len(html),'sha256':sha(html),'sourceSHA256':sha(src.read_bytes())},'diagnostic':{'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())},'bundle':{'original':sha(bundle),'diagnostic':sha(q.encode()),'reverseExact':True,'singleUniqueInsertion':True,'entireHTMLReverseExact':True},'sourceReverseExact':True,'shaderUnchanged':source[:start]==old[:old.index(mark)] and source[end:]==old[old.index('\n // Main receiver pass',old.index(mark)):]}
assert R['shaderUnchanged'];(P/'R18-WATER-R3-LAMP-PATH-DIAGNOSTIC-CPU.json').write_text(json.dumps(R,indent=2)+'\n');print(R)
