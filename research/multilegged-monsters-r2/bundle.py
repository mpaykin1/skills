import pathlib,base64,subprocess,sys,shutil
p=pathlib.Path.cwd()
for name,src in [('Compact',p/'lod50-filter.glb'),('HQ',pathlib.Path(sys.argv[1]))]:
 (p/'asset.mjs').write_text('export const sourceGLB="'+base64.b64encode(src.read_bytes()).decode()+'";\n')
 subprocess.run([str(p/'node_modules/.bin/esbuild'),'viewer.mjs','--bundle','--format=iife','--target=es2020','--minify','--outfile=viewer.js'],check=True);subprocess.run([sys.executable,'pack.py'],check=True);shutil.copyfile('Chitin2.html','Chitin2-'+name+'.html');shutil.copyfile('pack.json','pack-'+name+'.json')
shutil.copyfile('Chitin2-Compact.html','Chitin2.html');shutil.copyfile('pack-Compact.json','pack.json')
(p/'asset.mjs').write_text('export const sourceGLB="'+base64.b64encode((p/'lod50-filter.glb').read_bytes()).decode()+'";\n')
