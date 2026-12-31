from pathlib import Path
import json,hashlib
# QA-only source hook injection at exact decoded runtime text, original packed payload & all CRC checks retained.
hook=Path('qa-hook.js').read_text();assert '</script' not in hook.lower()
for name,p in [('source',Path('../wyvern-w33/Needlewing-W33.html')),('candidate',Path('Needlewing-W34.html'))]:
 b=p.read_bytes();s=b.decode('ascii');target='script.textContent=runtime;document.head.appendChild(script)';assert s.count(target)==1
 replacement='script.textContent=runtime.replace("window.testRender=", '+json.dumps(hook+'window.testRender=',ensure_ascii=True)+');document.head.appendChild(script)'
 s2=s.replace(target,replacement);assert s2.replace(replacement,target)==s
 Path('qa-'+name+'.html').write_bytes(s2.encode('ascii'));print(name,hashlib.sha256(b).hexdigest(),hashlib.sha256(s2.encode()).hexdigest())
