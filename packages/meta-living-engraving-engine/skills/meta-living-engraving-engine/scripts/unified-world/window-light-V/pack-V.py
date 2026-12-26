from pathlib import Path
import hashlib
forge=Path('window-light-forge.js').read_text();shader=Path('window-light-shader.js').read_text();hooks=Path('window-light-hooks.js').read_text();depth=Path('static-depth-manifest-V.json').read_text()
assert hashlib.sha256(Path('mobile-rollback.html').read_bytes()).hexdigest()=='0e06645531b69f416bae58a342ca3f430b46199f55bbd02cb062bf7a96a8d048','static depth requires exact prior source world; rebake or explicitly disable on changed layout/geometry'
assert hashlib.sha256(Path('master-rollback.html').read_bytes()).hexdigest()=='3e17a8182de0954cc93b87fbf6cd8735bbe97f2fabd4bc4cdaeb3a0d3763ac78'
for mode in ['master','mobile','raw','baseline']:
 s=Path('master-rollback.html' if mode=='master' else 'mobile-rollback.html').read_text()
 marker='const haze=`';assert s.count(marker)==1;s=s.replace(marker,forge+'\nconst VSTATIC_DEPTH='+depth+';\nconst VSTEP=VWINDOWLIGHT.create(T,'+('true'if mode=='raw'else'false')+',VSTATIC_DEPTH);\n'+shader+'\n'+marker)
 marker="shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>'";assert s.count(marker)==1;s=s.replace(marker,"VCompile(shader,material);\n "+marker)
 marker="material.customProgramCacheKey=()=> 'unified-violet-material-v1';";assert s.count(marker)==1;s=s.replace(marker,"material.customProgramCacheKey=()=> 'unified-violet-material-v1-V';")
 marker="if(n.startsWith('window'))return materials[n]=UWindowMaterial(T,n);";assert s.count(marker)==1;s=s.replace(marker,"if(n.startsWith('window')){let z=UWindowMaterial(T,n);z.userData.noVLight=n!=='windowReveal';return materials[n]=z;}")
 marker="par.userData={id:a.name,kind:'house'};let parts=[];";assert s.count(marker)==1;s=s.replace(marker,"par.userData={id:a.name,kind:'house'};VSTEP.register(model,par,a.name,false);let parts=[];")
 marker='a.populate(a.model);a.high=hi;';assert s.count(marker)==1;s=s.replace(marker,'VSTEP.register(a.model,a.par,a.id,hi);'+marker)
 marker='function draw(t){';assert s.count(marker)==1;s=s.replace(marker,"for(const m of new Set([...Object.values(mats),...chunks.map(c=>c.mat)]))VCustom(m);\n"+marker)
 marker='renderer.render(scene,cam);frame++;';assert s.count(marker)==1;s=s.replace(marker,"VSTEP.activate(cam,inspect?.id);renderer.render(scene,cam);frame++;")
 marker='D.project=id=>';assert s.count(marker)==1;s=s.replace(marker,hooks+'\n'+marker)
 marker='if(!inspect)route(t);else orb();';assert s.count(marker)==1;s=s.replace(marker,'if(!inspect){if(vManualCamera){cam.position.set(...vManualCamera.eye);cam.lookAt(...vManualCamera.target)}else route(t)}else orb();')
 if mode=='baseline':s=s.replace('const VSTEP=VWINDOWLIGHT.create(T,false,VSTATIC_DEPTH);','const VSTEP=VWINDOWLIGHT.create(T,false,VSTATIC_DEPTH);VSTEP.control(false);')
 name='baseline-inspection.html'if mode=='baseline'else'Violet-Titan-Window-Light-V'+(''if mode=='master'else'-Mobile'if mode=='mobile'else'-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
