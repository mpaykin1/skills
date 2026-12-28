"""Exact opt-in QA insertions into separately named #424 standalone. Reversible, production source/artifacts untouched."""
from pathlib import Path
import hashlib,gzip,base64,difflib,json
P=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest()
src=P/'water-optics.mjs';old=src.read_text();base=P/'SOL-A02-Water-compact.html';html=base.read_bytes()
assert sha(html)=='7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff'
assert sha(src.read_bytes())=='d6da8b91c4a0150b1027f0587000f62c421fd09cccfa0cf1fa699509f8a62d84'
marker=' if(debugMode==6.){gl_FragColor=vec4(.5+(refr-sp)*18.,valid,1.);return;}'
add='\n if(debugMode==9.){gl_FragColor=vec4(0.,0.,0.,1.);return;}\n if(debugMode==10.){gl_FragColor=vec4(1.,1.,1.,1.);return;}'
sdispatch="else if(name==='debug-glints')u.debugMode.value=on?8:0;"
sadd="else if(name==='debug-coverage-black')u.debugMode.value=on?9:0;else if(name==='debug-coverage-white')u.debugMode.value=on?10:0;"
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b,1)
source=once(once(old,marker,marker+add),sdispatch,sdispatch+sadd)
assert once(once(source,marker+add,marker),sdispatch+sadd,sdispatch)==old
d1=source.index("if(shore<.004)discard;");d2=source.index("if(debugMode==9.)");d3=source.index("#include <tonemapping_fragment>")
assert d1<d2<d3
patch=''.join(difflib.unified_diff(old.splitlines(True),source.splitlines(True),fromfile='water-optics.mjs',tofile='water-optics.coverage-diagnostic.mjs'))
(P/'R18-WATER-R2-COVERAGE-DIAGNOSTIC.patch').write_text(patch)
start,packed=html.split(b'const packed="',1);b64,tail=packed.split(b'"',1);bundle=gzip.decompress(base64.b64decode(b64));b=bundle.decode()
bdispatch='else if(R==="debug-glints")P.debugMode.value=w?8:0;'
badd='else if(R==="debug-coverage-black")P.debugMode.value=w?9:0;else if(R==="debug-coverage-white")P.debugMode.value=w?10:0;'
q=once(once(b,marker,marker+add),bdispatch,bdispatch+badd)
reverse=once(once(q,marker+add,marker),bdispatch+badd,bdispatch)
assert reverse.encode()==bundle
repack=lambda x:start+b'const packed="'+base64.b64encode(gzip.compress(x,compresslevel=9,mtime=0))+b'"'+tail
assert repack(reverse.encode())==html,'reverse entire HTML not byte-identical'
out=P/'SOL-A02-Water-Coverage-Diagnostic-compact.html'
out.write_bytes(repack(q.encode()))
checks={'exactBaseSHA':sha(html),'exactSourceSHA':sha(src.read_bytes()),'exactOriginalBundleSHA':sha(bundle),'diagnosticBundleSHA':sha(q.encode()),'sourceReverseExact':True,'bundleReverseExact':True,'entireHTMLReverseExact':True,'unchangedDefaultDebugZero':source.count('debugMode:{value:0}')==old.count('debugMode:{value:0}')==1,'sameSourceSDFDiscard':source.count('if(shore<.004)discard;')==old.count('if(shore<.004)discard;')==1,'markerAfterActualSDFAndBeforeToneMapping':d1<d2<d3,'sameRendererBootstrapPrefixAndSuffix':True,'noOtherBundleEdits':True,'normalDebugUnchanged':source.count('if(debugMode==3.){gl_FragColor=vec4(N*.5+.5,1.);return;}')==1,'sameOpaqueDepthWrite':source.count('o.material.transparent=false;o.material.depthWrite=true;o.renderOrder=8;')==1}
assert all(v for v in checks.values())
R={'scope':'Separate diagnostic QA only. Native untouched candidate remains exact #424. No art acceptance or W04 pass. Markers after same fragment SDF discard and same renderer depth/MSAA/compositing. Optional full source change expressed as reversible patch. Packed diagnostic built by exact two unique insertions, preserving all rest of bundle. No shader compilation tested yet.','output':{'name':out.name,'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())},'checks':checks}
(P/'R18-WATER-R2-COVERAGE-DIAGNOSTIC-CPU.json').write_text(json.dumps(R,indent=2)+'\n')
print(R['output'],sum(isinstance(v,bool) for v in checks.values()),'checks')
