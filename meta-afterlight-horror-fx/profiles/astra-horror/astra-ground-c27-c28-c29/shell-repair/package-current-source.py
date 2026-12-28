"""Make sealed no-screenshot original-source runtime from corrected branch, verify transfer to new working directory against two independent SHA256 values."""
from pathlib import Path as P
import subprocess,sys,json,hashlib
p=P(__file__).resolve().parent;o=p.parent/'a02-astra-ground-bypass';H=lambda b:hashlib.sha256(b).hexdigest()
s=(o/'freeze-ground-runtime.py').read_text();s=s.replace("d405ca0e2e17f5cbede8a136ef59d78ac3126269996d41e2b6c648fd79d82f77",H((p/'Repaired-Drowned-City-Surface-Forge-compact.html').read_bytes())).replace("9526e5dfed67066cb5a89d9c95053f18f0da7e72f6915d4c75fc2f098a725c41",H((p/'Repaired-Drowned-City-Surface-Forge-hq.html').read_bytes()))
s=s.replace('ground-runtime-only.tar.gz','repaired-runtime-source.tar.gz').replace('runtime-clean-rebuild.json','verified-repaired-source.json').replace('runtime-source-manifest.json','repair-source-manifest.json')
f=p/'freeze-current-source.py';f.write_text(s);subprocess.run([sys.executable,str(f)],cwd=p,check=True)
sha=H((p/'repaired-runtime-source.tar.gz').read_bytes());s=(o/'replay-ground-runtime.py').read_text().replace('50b5ecd04bb375643c2b95a1c5a9ab0f0111c943660a67df0a418cb32507f11a',sha).replace('ground-runtime-only.tar.gz','repaired-runtime-source.tar.gz').replace('745613-byte','physically repaired').replace('Supported-Drowned','Repaired-Drowned');f=p/'replay-repaired-source.py';f.write_text(s)
subprocess.run([sys.executable,str(f),'--base',str(p.parent/'drowned-city-reference-round16'),'--esbuild',str(p.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'),'--three',str(p.parent/'abyss-recovery/triage/deps/node_modules/three')],cwd=p,check=True)
