import sys,re
sys.path.insert(0,'..')
from analyze_X import *
hook="""D.xScreenMask=()=>{if(!inspect)throw Error('inspection required');let a=assets.find(x=>x.id===inspect.id);if(!a)throw Error('actor required');let vis=a.par.visible;a.par.visible=false;draw(phase);let p=canvas.toDataURL();a.par.visible=vis;draw(phase);return p};"""
old=Path('../mobile-rollback.html').read_text();m='resize();D.ready=true;requestAnimationFrame(tick)';assert old.count(m)==1;Path('old-diagnostic.html').write_text(old.replace(m,hook+m,1))
s=Path('../Violet-Titan-Atlas-Color-X-Mobile.html').read_text();a=list(re.finditer(r'globalScript\("([^"]*)"\);',s));m0=a[-1];code=gun(m0.group(1)).decode();assert code.count(m)==1;new=pack(code.replace(m,hook+m,1).encode());Path('color-diagnostic.html').write_text(s[:m0.start(1)]+new+s[m0.end(1):])
print('only diagnostic mask hook, original candidate bytes untouched')
