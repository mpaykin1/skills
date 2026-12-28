"""Exercise *actual* R16 entry and tested patch under Three.js without a renderer. Canvas pixels mocked; visuals tested separately."""
from pathlib import Path
import subprocess
p=Path(__file__).resolve().parent
s=(p/'entry-tail.mjs').read_text()
s=s[:s.index(' const referenceBounceCamera=')]
s=s[s.index('const V='):]
s=s[:s.index('const renderer=')]+s[s.index('const camera='):]
s=s[:s.index('const ray=new T.Raycaster();function tap')]+s[s.index('async function main(){'):]
js="""const window=globalThis;window.window=window;const location={search:process.env.AUTHOR?'?ground-author':'?ground-proof'},innerHeight=490,innerWidth=844;
const noop=()=>{},can=()=>{const ops=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:s=>({width:String(s).length*10})},{get:(t,k)=>t[k]||noop});return {getContext:()=>ops}};globalThis.document={createElement:can};"""
js+= (p/'entry-head.mjs').read_text()+'\n'+(p/'art-kit.source.js').read_text()+'\n'+s
js+=((p/'compare-optical-cpu.part').read_text() if __import__('os').environ.get('PATHS') else '')+(p/'cpu-report.part').read_text()
if __import__('os').environ.get('SITE_STUDY'):js='globalThis.__shoreBlockers=[];\n'+js+'''\nfs.writeFileSync('channel-placement-study.json',JSON.stringify(globalThis.__shoreBlockers));'''
f=p/'cpu-exact-generated.mjs';f.write_text(js)
subprocess.run(['node',str(f)],check=True)
