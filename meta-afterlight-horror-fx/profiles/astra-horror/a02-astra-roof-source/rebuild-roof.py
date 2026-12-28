"""R16 -> independent RF source. Run in a scratch copy with adjacent R16 and the pinned dependencies.
Uses only files in the R16 source tree plus this patch and original generator. No reference pixels are embedded.
"""
from pathlib import Path
from hashlib import sha256
from shutil import copyfile
import subprocess,sys,re
p=Path(__file__).resolve().parent
r=(Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'drowned-city-reference-round16').resolve()
assert sha256((r/'Drowned-City-Surface-Forge-compact.html').read_bytes()).hexdigest()=='a4cc8f60134e073fceb5402836c66471b6362f69a809486416950247c7d40a87'
for n in ['build.py','art-kit.source.js','entry-head.mjs','entry-tail.mjs','worker.mjs','arcade-masonry-layer.mjs','architecture-reference.mjs','city-hill-source.mjs','city-window-interior.mjs','clock-composition.mjs','clock-module.mjs','clock-world-support.mjs','hanging-cable-source.mjs','height-depth-fog.mjs','kiosk-module.mjs','legacy-material-std08.mjs','local-source-contrast.mjs','material-detail-v2.mjs','prop-weathering.mjs','roof-rain.mjs','surface-forge.mjs','tram-module.mjs','tram-weathered-enamel.mjs','water-optics.mjs','wet-bounce-source.mjs','asset-integration.mjs','weathered-materials.mjs']:
 copyfile(r/n,p/n)
subprocess.run(['patch','-p1','-i',str(p/'R16-roof-integration.patch')],cwd=p,check=True)
subprocess.run([sys.executable,'build.py'],cwd=p,check=True)
