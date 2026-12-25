"""Exact 0.1.14 input, weather only original building stone surfaces; actual raw-reference variant."""
import json,hashlib
from pathlib import Path
js=Path('masonry-weather.js').read_text();atlas=Path('masonry-atlas.js').read_text()
for mode in ['master','mobile','raw']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const materials={};function bmat(n)'
 assert s.count(marker)==1;s=s.replace(marker,js+'\n'+atlas+'\nconst Q_RAW='+('true' if mode=='raw' else 'false')+';\n'+marker)
 old="return materials[n]=applyHaze(new T.MeshStandardMaterial({color:cols[n]||0xa59d92,map:bm[kind+'-original-albedo'],normalMap:bm[kind+'-original-normal'],normalScale:new T.Vector2(.55,.55),metalness:kind==='metal'?.6:0,roughness:.86,side:T.DoubleSide}));"
 assert s.count(old)==1
 s=s.replace(old,"let mat=applyHaze(new T.MeshStandardMaterial({color:cols[n]||0xa59d92,map:bm[kind+'-original-albedo'],normalMap:bm[kind+'-original-normal'],normalScale:new T.Vector2(.55,.55),metalness:kind==='metal'?.6:0,roughness:.86,side:T.DoubleSide}));if(kind==='stone')QWeatherMaterial(mat);return materials[n]=mat;")
 marker='const par=parentLayout(a,box);par.name=a.name;'
 assert s.count(marker)==1;s=s.replace(marker,"QSTONE.weather(T,model,seeds[a.name],false,Q_RAW);qWeatherStats.buildings[a.name]={low:{...model.weather,records:undefined}};delete model.weather.records;const par=parentLayout(a,box);par.name=a.name;")
 marker="a.model=F.build(T,a.id,seeds[a.id],{high:true});"
 assert s.count(marker)==1;s=s.replace(marker,marker+"QSTONE.weather(T,a.model,seeds[a.id],true,Q_RAW);qWeatherStats.buildings[a.id].high={...a.model.weather,records:undefined};delete a.model.weather.records;")
 marker='D.terrainSource=TC.stats;'
 assert s.count(marker)==1;s=s.replace(marker,marker+'D.masonryStats=qWeatherStats;')
 # No prior maps, forest, terrain, native actor/source, layout or interaction changes.
 name='Violet-Titan-Masonry-Q'+('' if mode=='master' else '-Mobile' if mode=='mobile' else '-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
