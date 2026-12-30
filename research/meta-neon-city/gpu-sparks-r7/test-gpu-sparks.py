"""Independent generic fixture, no private city data. Real WebGL2 software-native test.
Usage: CHROMIUM=/path/to/chromium python test-gpu-sparks.py
"""
from pathlib import Path
import os,json,math,tempfile
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parent
def main():
 with tempfile.TemporaryDirectory() as td:
  path=Path(td)/'fixture.html'
  path.write_text('<!doctype html><canvas id="c" width="320" height="180"></canvas><script>'+ (P/'gpu-sparks.js').read_text()+'''
const gl=document.getElementById('c').getContext('webgl2',{preserveDrawingBuffer:true});
const emitters=[{id:11,group:0,position:[-.2,.1,0],forward:[0,0,1],right:[1,0,0]},{id:24,group:1,position:[.3,-.1,0],forward:[0,0,1],right:[1,0,0]}];
const a=createBrokenSignSparks(gl,emitters),fallback=createBrokenSignSparks(gl,emitters,{forceUnsupported:true});
window.test={a,fallback,gl};
</script>''')
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
   page=browser.new_page();page.goto(path.as_uri());r=page.evaluate('''()=>{let {a,fallback,gl}=test;if(!a.supported)throw Error(a.reason);let ref=a.reference(),checks=[],m=0;for(let t of [0,1,31,80,119,120,121,6,85]){
      a.update(t/60);let values=a.read();for(let i=0;i<ref.count;i++){let idx=i*4,age=(t%120+ref.origin[idx+3])%120,s=age/60,v=ref.velocity.slice(idx,idx+4);let ex=age<v[3]?[v[0]*s,v[1]*s-3.75*s*s,v[2]*s,age]:[0,0,0,age];for(let j=0;j<4;j++)m=Math.max(m,Math.abs(ex[j]-values[idx+j]));}
      let b=a.audit();a.update(t/60);checks.push({t,unchanged:a.audit().passes===b.passes,pad:values.slice(ref.count*4).every(x=>x===0)});
     }let before=a.audit();let id=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,320,180);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);a.draw(id,320,180,false,true);a.draw(id,320,180,true,true);let after=a.audit();let neg=fallback.audit();return{maxError:m,checks,draws:after.draws-before.draws,passes:after.passes-before.passes,fallback:neg,gl:gl.getError()};}''');browser.close()
  assert r['maxError']<2e-5 and all(c['unchanged'] and c['pad'] for c in r['checks']) and r['draws']==2 and r['passes']==0 and not r['fallback']['supported'] and r['gl']==0,r
  print(json.dumps(r,indent=2))
if __name__=='__main__':main()
