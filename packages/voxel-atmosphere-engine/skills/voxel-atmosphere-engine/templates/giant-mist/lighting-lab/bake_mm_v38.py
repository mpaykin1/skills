import json, copy, subprocess, pathlib, sys
root=pathlib.Path(__file__).parent
base=json.loads((root/'mm_skin_base.ptex').read_text(encoding='utf-8'))
out=root/'mm_baked';out.mkdir(exist_ok=True)
exe=next((root/'material-maker-1.8').rglob('material_maker.exe'))
for name,scale,stretch,amount in [('giant_skin',28,1.35,.36),('giant_claw',52,3.8,.22)]:
 d=copy.deepcopy(base);d['name']=name
 for n in d['nodes']:
  p=n['parameters']
  if n['name']=='voronoi_0':p.update(scale_x=scale,scale_y=scale,stretch_y=stretch,randomness=.87)
  if n['name']=='normal_map_0':p['amount']=amount
  if n['name']=='colorize_1':
   for i,pt in enumerate(p['gradient']['points']):pt.update(r=.28+.44*i,g=.28+.44*i,b=.28+.44*i)
  if n['name']=='colorize_3':
   for i,pt in enumerate(p['gradient']['points']):
    v=(.42+.34*i) if name=='giant_skin' else (.21+.30*i)
    pt.update(r=v,g=v,b=v)
 f=out/(name+'.ptex');f.write_text(json.dumps(d),encoding='utf-8')
 print('BAKE',name,flush=True)
 subprocess.run([str(exe),'--export-material','-t','Godot/Godot 4 Standard','-o',str(out),'--size','256',str(f)],cwd=exe.parent,timeout=90,check=True)
print([p.name for p in out.iterdir()],flush=True)
