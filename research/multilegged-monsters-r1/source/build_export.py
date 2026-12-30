"""Prepare private browser source for actual GLTFExporter and native compressed-GLB import."""
from pathlib import Path
import subprocess
p=Path(__file__).resolve().parent
h=(p/'Chitin1.html').read_text();a=h.index('<script>');b=h.index('</body>')
for name,out in [('export-viewer','export'),('verify-export-viewer','verify-export')]:
 subprocess.run([str(p/'node_modules/.bin/esbuild'),name+'.mjs','--bundle','--format=iife','--target=es2020','--minify','--outfile='+name+'.js'],cwd=p,check=True)
 (p/(out+'.html')).write_text(h[:a]+'<script>'+(p/(name+'.js')).read_text()+'</script>'+h[b:])
