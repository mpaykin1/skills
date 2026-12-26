from pathlib import Path
import hashlib
js=Path('wood-weather.js').read_text();atlas=Path('wood-atlas.js').read_text();hook=Path('wood-detail-hook.js').read_text()
for mode in ['master','mobile','raw']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const materials={};function bmat(n)';assert s.count(marker)==1;s=s.replace(marker,js+'\n'+atlas+'\nconst T_RAW='+('true' if mode=='raw' else 'false')+';\n'+marker)
 marker="if(kind==='metal')SIronMaterial(mat,n);";assert s.count(marker)==1;s=s.replace(marker,marker+"if(kind==='wood')TWoodMaterial(mat);")
 marker='delete model.ironWeather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'TWOOD.weather(T,model,seeds[a.name],false,T_RAW);tWoodStats.buildings[a.name]={low:{...model.woodWeather,records:undefined}};delete model.woodWeather.records;')
 marker='delete a.model.ironWeather.records;';assert s.count(marker)==1;s=s.replace(marker,marker+'TWOOD.weather(T,a.model,seeds[a.id],true,T_RAW);tWoodStats.buildings[a.id].high={...a.model.woodWeather,records:undefined,detailParts:a.model.woodWeather.records.map(x=>({index:x.partIndex,kind:x.kind,pattern:x.pattern,depth:x.depth,normal:x.sourceNormal,axis:x.grainAxis,focus:x.focus,length:x.splitHalfLength}))};delete a.model.woodWeather.records;')
 marker='D.ironStats=sIronStats;';assert s.count(marker)==1;s=s.replace(marker,marker+'D.woodStats=tWoodStats;')
 marker='D.project=id=>';assert s.count(marker)==1;s=s.replace(marker,hook+'\n'+marker)
 name='Violet-Titan-Wood-T'+('' if mode=='master' else '-Mobile' if mode=='mobile' else '-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
s=Path('mobile-rollback.html').read_text();marker='D.project=id=>';assert s.count(marker)==1;Path('baseline-inspection.html').write_text(s.replace(marker,hook+'\n'+marker))
