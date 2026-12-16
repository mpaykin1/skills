"""Build the experimental lighting/terrain variant or offline path trace diagnostic."""
import argparse,pathlib,shutil,subprocess,sys,tempfile
ROOT=pathlib.Path(__file__).resolve().parent
PRESET=ROOT.parent
RUNTIME=PRESET.parents[3]/'runtime'
def main():
 p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=pathlib.Path);p.add_argument('--reference',action='store_true');p.add_argument('--surface',action='store_true');a=p.parse_args()
 out=a.out.resolve()
 if out.exists():raise SystemExit('Destination exists')
 npm=shutil.which('npm.cmd') or shutil.which('npm')
 if not npm or not shutil.which('node'):raise SystemExit('Node and npm required')
 with tempfile.TemporaryDirectory(prefix='giant-light-') as tmp:
  t=pathlib.Path(tmp)
  for n in ('package.json','package-lock.json','atmosphere_fx.js','terrain_eroded.json','sun_palette.json','scene_v30.js','pack_html_v30.py','scene_reference.js','pack_html_reference.py','atmosphere_fx_v31.js','scene_v32.js','pack_html_v32.py','robe_xpbd.json','scene_v33.js','pack_html_v33.py','scene_reference_v2.js','pack_html_reference_v2.py','scene_v34.js','pack_html_v34.py','takram_sky_lut.json','takram_irradiance.json','Takram-LICENSE.txt','scene_v35.js','pack_html_v35.py','takram_cycle_lut.json'):
   shutil.copy2(ROOT/n,t/n)
  for n in ('giant_hand_v2.glb','monk_mesh_v27.json'):shutil.copy2(PRESET/n,t/n)
  shutil.copy2(RUNTIME/'giant_mist.js',t/'giant_mist.js')
  shutil.copytree(RUNTIME/'vendor',t/'vendor');shutil.copytree(ROOT/'erosion-vendor',t/'erosion-vendor')
  if a.surface:
   for n in ('scene_v38.js','live_atmosphere.js','giant_mist_wake.js','mm_surface_maps.json','mm_license.txt','pack_html_v38.py'):shutil.copy2(ROOT/n,t/n)
   shutil.copy2(ROOT/'vendor/VolumeRenderer_wake.js',t/'vendor/VolumeRenderer_wake.js')
  subprocess.run([npm,'ci','--no-audit','--no-fund'],cwd=t,check=True)
  tag='reference_v2' if a.reference else ('v38' if a.surface else 'v35')
  subprocess.run(['node','-e',f"require('esbuild').buildSync({{entryPoints:['scene_{tag}.js'],bundle:true,format:'iife',minify:true,outfile:'bundle_{tag}.js'}})"],cwd=t,check=True)
  subprocess.run([sys.executable,'-X','utf8','pack_html_'+tag+'.py'],cwd=t,check=True)
  out.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(t/('GiantMist_'+tag+'.html'),out)
 print(out)
if __name__=='__main__':main()
