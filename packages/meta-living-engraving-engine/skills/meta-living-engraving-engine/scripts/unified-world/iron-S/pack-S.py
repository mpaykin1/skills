from pathlib import Path
import hashlib
js=Path('iron-weather.js').read_text();atlas=Path('iron-atlas.js').read_text();hook=Path('detail-hook.js').read_text()
for mode in ['master','mobile','raw']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const materials={};function bmat(n)';assert s.count(marker)==1;s=s.replace(marker,js+'\n'+atlas+'\nconst S_RAW='+('true' if mode=='raw' else 'false')+';\n'+marker)
 marker="if(kind==='roof')RRoofMaterial(mat,n);";assert s.count(marker)==1;s=s.replace(marker,marker+"if(kind==='metal')SIronMaterial(mat,n);")
 marker='delete model.roofWeather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'SIRON.weather(T,model,seeds[a.name],false,S_RAW);sIronStats.buildings[a.name]={low:{...model.ironWeather,records:undefined}};delete model.ironWeather.records;')
 marker='delete a.model.roofWeather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'SIRON.weather(T,a.model,seeds[a.id],true,S_RAW);sIronStats.buildings[a.id].high={...a.model.ironWeather,records:undefined,detailParts:a.model.ironWeather.records.map(x=>({index:x.partIndex,kind:x.kind,pattern:x.pattern,depth:x.depth,normal:x.sourceNormal}))};delete a.model.ironWeather.records;')
 marker='D.roofStats=rRoofStats;';assert s.count(marker)==1;s=s.replace(marker,marker+'D.ironStats=sIronStats;')
 marker='D.project=id=>';assert s.count(marker)==1;s=s.replace(marker,hook+'\n'+marker)
 name='Violet-Titan-Iron-S'+('' if mode=='master' else '-Mobile' if mode=='mobile' else '-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())

s=Path('mobile-rollback.html').read_text();marker='D.project=id=>';assert s.count(marker)==1;Path('baseline-inspection.html').write_text(s.replace(marker,hook+'\n'+marker))
