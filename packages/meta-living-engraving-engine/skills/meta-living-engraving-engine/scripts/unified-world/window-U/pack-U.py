from pathlib import Path
import hashlib
js=Path('window-forge.js').read_text();mat=Path('window-material.js').read_text();hook=Path('window-hook.js').read_text()
for mode in ['master','mobile','raw','baseline']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const materials={};function bmat(n)'; assert s.count(marker)==1;s=s.replace(marker,js+'\n'+mat+'\nconst U_RAW='+('true' if mode=='raw' else 'false')+';\n'+marker)
 marker='function bmat(n){if(materials[n])return materials[n];';assert s.count(marker)==1;s=s.replace(marker,marker+"if(n.startsWith('window'))return materials[n]=UWindowMaterial(T,n);")
 for old,new in [('delete model.woodWeather.records;','model'),('delete a.model.woodWeather.records;','a.model')]:
  assert s.count(old)==1
  name='a.name' if new=='model' else 'a.id';lod='false' if new=='model' else 'true';level='low' if new=='model' else 'high'
  s=s.replace(old,old+f'{new}.windowLayer=UWINDOW.build(T,{new},seeds[{name}],{lod},U_RAW);uWindowStats.buildings[{name}]={{...uWindowStats.buildings[{name}],{level}:{{...{new}.windowLayer,geometry:undefined,parts:undefined}}}};'+('' if mode=='baseline' else f'Object.assign({new}.geometry,{new}.windowLayer.geometry);'))
 marker='D.woodStats=tWoodStats;';assert s.count(marker)==1;s=s.replace(marker,marker+'D.windowStats=uWindowStats;')
 marker='D.project=id=>';assert s.count(marker)==1;s=s.replace(marker,hook+'\n'+marker)
 name='baseline-inspection.html' if mode=='baseline' else 'Violet-Titan-Window-U'+('' if mode=='master' else '-Mobile' if mode=='mobile' else '-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
