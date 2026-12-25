"""Exact 0.1.15 inputs, roof tiles only; Q geometry and payload unchanged."""
from pathlib import Path
import hashlib
js=Path('roof-weather.js').read_text();atlas=Path('roof-atlas.js').read_text()
for mode in ['master','mobile','raw']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const materials={};function bmat(n)';assert s.count(marker)==1;s=s.replace(marker,js+'\n'+atlas+'\nconst R_RAW='+('true' if mode=='raw' else 'false')+';\n'+marker)
 marker="if(kind==='stone')QWeatherMaterial(mat);";assert s.count(marker)==1;s=s.replace(marker,marker+"if(kind==='roof')RRoofMaterial(mat,n);")
 marker='delete model.weather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'RROOF.weather(T,model,seeds[a.name],false,R_RAW);rRoofStats.buildings[a.name]={low:{...model.roofWeather,records:undefined}};delete model.roofWeather.records;')
 marker='delete a.model.weather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'RROOF.weather(T,a.model,seeds[a.id],true,R_RAW);rRoofStats.buildings[a.id].high={...a.model.roofWeather,records:undefined};delete a.model.roofWeather.records;')
 marker='D.masonryStats=qWeatherStats;';assert s.count(marker)==1;s=s.replace(marker,marker+'D.roofStats=rRoofStats;')
 name='Violet-Titan-Roof-R'+('' if mode=='master' else '-Mobile' if mode=='mobile' else '-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
