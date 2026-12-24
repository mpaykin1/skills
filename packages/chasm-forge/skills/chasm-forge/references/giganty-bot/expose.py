import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
a='// новая ночь: меняются только овраг и деревья'
assert s.count(a)==1
s=s.replace(a,'window.__GM=GM;'+('window.__TXL=TXL;' if 'const TXL=' in s else '')+'window.__W=W;window.__geo=geo;window.__gl=gl;\n'+a)
b='function camView(w,h){'
assert s.count(b)==1
s=s.replace(b,b+'if(window.__CF)CAM.f=window.__CF.slice();if(window.__AZ!=null)CAM.az=window.__AZ;if(window.__TI!=null)CAM.tilt=window.__TI;if(window.__CD)CAM.d=window.__CD;')
s=s.replace('<head>','<head><script>(()=>{let s=12345;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}})()</script>',1)
open(dst,'w',encoding='utf-8').write(s)
