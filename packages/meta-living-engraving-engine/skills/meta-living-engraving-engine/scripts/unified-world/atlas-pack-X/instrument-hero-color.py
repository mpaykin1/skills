import sys,re
sys.path.insert(0,'..')
from analyze_X import *
hook="""D.xFixedHeroView=()=>{if(inspect?.id!=='Archivist')throw Error('hero only');let a=assets.find(q=>q.id==='Archivist');a.par.updateMatrixWorld(true);let b=new T.Box3();for(let m of a.parts)b.union(new T.Box3().setFromObject(m));inspect.center=b.getCenter(new T.Vector3());let f=T.MathUtils.degToRad(cam.fov),h=2*Math.atan(Math.tan(f/2)*cam.aspect);inspect.r=b.getSize(new T.Vector3()).length()*.53/Math.sin(Math.min(f,h)/2);draw(phase);return {r:inspect.r,center:inspect.center.toArray()}};D.xScreenMask=()=>{if(!inspect)throw Error('inspection required');let a=assets.find(x=>x.id===inspect.id);if(!a)throw Error('actor required');let vis=a.par.visible;a.par.visible=false;draw(phase);let p=canvas.toDataURL();a.par.visible=vis;draw(phase);return p};"""
old=Path('../mobile-rollback.html').read_text();m='resize();D.ready=true;requestAnimationFrame(tick)';assert old.count(m)==1;Path('old-diagnostic.html').write_text(old.replace(m,hook+m,1))
s=Path('../Violet-Titan-Atlas-Color-X-Mobile.html').read_text();a=list(re.finditer(r'globalScript\("([^"]*)"\);',s));m0=a[-1];code=gun(m0.group(1)).decode();assert code.count(m)==1;new=pack(code.replace(m,hook+m,1).encode());Path('color-diagnostic.html').write_text(s[:m0.start(1)]+new+s[m0.end(1):])
print('only diagnostic mask hook, original candidate bytes untouched')
