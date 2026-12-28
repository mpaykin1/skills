from pathlib import Path as P
p=P(__file__).resolve().parent;f=p/'native-final.cjs';s=f.read_text()
needle="if(mode==='compact'){if(await p.evaluate"
repl="""if(mode==='compact'){for(const id of ['C27','C28','C29']){await pose(h);await call('groundFamilySource',[id,false]);await pose(h);const off=await snap('hero-'+id+'-off');await call('groundFamilySource',[id,true]);await pose(h);const on=await snap('hero-'+id+'-return');pairs['hero-'+id]={changed:off.sha256!==frames.hero.sha256,exact:on.sha256===frames.hero.sha256};}
 if(await p.evaluate"""
assert s.count(needle)==1;s=s.replace(needle,repl)
# The normal tap action must restore camera/time before a QA render request. Save an unforced native frame as well as the subsequent deterministic draw, distinctly identified.
old="let after=await camera(),afterTime=await p.evaluate(()=>waterProbe().time);await call('exitInspectTest');"
new="""let after=await camera(),afterTime=await p.evaluate(()=>waterProbe().time);await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));let naturalAfterTap=await snap('natural-return-'+n);await call('exitInspectTest');"""
assert old in s;s=s.replace(old,new).replace('afterTime,restored,returnExact:','afterTime,naturalAfterTap,naturalFramebufferReturn:naturalAfterTap.sha256===found.beforePixels.sha256,restored,returnExact:')
f.write_text(s)
