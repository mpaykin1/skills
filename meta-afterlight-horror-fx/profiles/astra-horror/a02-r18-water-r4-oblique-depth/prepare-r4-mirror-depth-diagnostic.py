"""Exact reversible QA-only dispatcher insertion, production R4 and R3 untouched."""
from pathlib import Path
import hashlib,gzip,base64,difflib,json
P=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest();src=P/'water-optics.mjs';base=P/'SOL-A02-Water-compact.html';old=src.read_text();html=base.read_bytes()
assert sha(html)=='38cf33ced83caa0e002e87a2502f35730c33e86206c8b1520006a09d5417b513'
assert sha(src.read_bytes())=='1811e72b1c14b50352d966b6d672ea987832b90120a1d00d9206e8d18e99cb35'
mark=" o.userData.reflectionSource=(name,on)=>{"
add="""
   if(name==='lamp-depth-split-state')return {mirrorEnabled:!opts.reflectionSources.probe().hidden.includes('lamp'),localEnabled:o.material.uniforms.reflectionLamp.value>.5,depthFilterEnabled:o.material.uniforms.depthFilter.value>.5,metricDepthEnabled:o.material.uniforms.mirrorMetricDepth.value>.5};
   if(name==='lamp-mirror-diagnostic'){opts.reflectionSources.hideSource('lamp',on);o.userData.invalidate();return;}
   if(name==='lamp-local-diagnostic'){o.material.uniforms.reflectionLamp.value=on?1:0;o.userData.invalidate();return;}"""
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
source=once(old,mark,mark+add);assert once(source,mark+add,mark)==old
patch=''.join(difflib.unified_diff(old.splitlines(True),source.splitlines(True),fromfile='water-optics.mjs',tofile='water-optics.depth-diagnostic.mjs'));(P/'R18-WATER-R4-DEPTH-DIAGNOSTIC.patch').write_text(patch)
head,pack=html.split(b'const packed="',1);b64,tail=pack.split(b'"',1);bundle=gzip.decompress(base64.b64decode(b64));b=bundle.decode()
bmark="I.userData.reflectionSource=(M,_)=>{"
badd='if(M==="lamp-depth-split-state")return{mirrorEnabled:!s.reflectionSources.probe().hidden.includes("lamp"),localEnabled:I.material.uniforms.reflectionLamp.value>.5,depthFilterEnabled:I.material.uniforms.depthFilter.value>.5,metricDepthEnabled:I.material.uniforms.mirrorMetricDepth.value>.5};if(M==="lamp-mirror-diagnostic"){s.reflectionSources.hideSource("lamp",_);I.userData.invalidate();return}if(M==="lamp-local-diagnostic"){I.material.uniforms.reflectionLamp.value=_?1:0;I.userData.invalidate();return}'
q=once(b,bmark,bmark+badd);rev=once(q,bmark+badd,bmark);assert rev.encode()==bundle
repack=lambda x:head+b'const packed="'+base64.b64encode(gzip.compress(x,compresslevel=9,mtime=0))+b'"'+tail
assert repack(rev.encode())==html
out=P/'SOL-A02-Water-Oblique-Depth-Diagnostic-compact.html';out.write_bytes(repack(q.encode()))
start=source.index(mark);end=source.index('\n // Main receiver pass',start);(P/'r4-depth-diagnostic-dispatch.js').write_text(source[start:end]+'\n')
R={'scope':'Single opt-in dispatcher insertion into R4 diagnostic only, not renderer or production changes. Byte-exact reverse to R4; new metric feature default and old exact fallback unchanged. No native yet.','original':{'bytes':len(html),'sha256':sha(html)},'diagnostic':{'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())},'sourceReverseExact':True,'bundleReverseExact':True,'entireHTMLReverseExact':True,'shaderUnchanged':source[:start]==old[:old.index(mark)] and source[end:]==old[old.index('\n // Main receiver pass',old.index(mark)):]}
assert R['shaderUnchanged'];(P/'R18-WATER-R4-DEPTH-DIAGNOSTIC-CPU.json').write_text(json.dumps(R,indent=2)+'\n');print(R)
