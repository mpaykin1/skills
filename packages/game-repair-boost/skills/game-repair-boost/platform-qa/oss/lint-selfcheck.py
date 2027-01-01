"""Confirm actual WebGL Lint detects an intentionally invalid call on a synthetic fixture."""
import argparse,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',default=os.getenv('CHROME_PATH'));p.add_argument('--module',default=str(Path(__file__).parent/'node_modules/webgl-lint/webgl-lint.js'));a=p.parse_args()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page();page.set_content('<canvas width="64" height="64"></canvas>');page.add_script_tag(path=a.module)
 result=page.evaluate("""()=>{let gl=document.querySelector('canvas').getContext('webgl2');if(!gl)return {available:false};let extension=!!gl.getExtension('GMAN_debug_helper');gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);let rejected=false,message='';try{gl.enable(-999)}catch(e){rejected=true;message=String(e).slice(0,200)}return {available:true,extension,validClear:true,invalidCallRejected:rejected,message}}""")
 print(json.dumps(result));b.close()
 assert result.get('extension') and result.get('invalidCallRejected'),result
