# Independent repeated parent-only controls; no candidate or threshold changes.
import ast,asyncio,json,time
from pathlib import Path
s=Path('native.py').read_text();s=s[:s.index('async def main():')];exec(compile(s,'native-prefix','exec'))
async def diag():
 out=[]
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=str(P.parent/'recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  for orientation,wh in [('L',(640,360)),('P',(360,640))]:
   ctx,page,errors,net,cold=await start(b,P/'NeonCityR21.html',wh);c=cams[0]['camera']
   for flags in [(True,False),(False,True),(False,False),(True,True)]:
    await page.evaluate('(v)=>{__cityQA.setGpuSparks(v[0]);__cityQA.setSparkLegacy(v[1])}',flags)
    a=await cap(page,c);d=await cap(page,c,zone=2);b1=await cap(page,c);b2=await cap(page,c);v={}
    for key in ['direct','mirror']:
     pa,pb,pb2=arr(a[key]),arr(b1[key]),arr(b2[key]);v[key]={'rawEqualityRepeatedAfterMarker':a[key]==b1[key],'rawEqualityRepeatedImmediate':b1[key]==b2[key],'differenceAnyAfterMarker':int(np.any(pa!=pb,axis=2).sum()),'difference3AfterMarker':pixels(pa,pb),'differenceAnyImmediate':int(np.any(pb!=pb2,axis=2).sum()),'difference3Immediate':pixels(pb,pb2)}
    v.update(orientation=orientation,flags=flags,pngAfterMarker=a['png']==b1['png'],pngImmediate=b1['png']==b2['png'],stateAfterMarker=a['state']==b1['state'],stateImmediate=b1['state']==b2['state'],drawAfterMarker=a['draws']==b1['draws'],drawImmediate=b1['draws']==b2['draws'],stateA=a['state'],stateB=b1['state']);out.append(v);print(v,flush=True);(D/'independent-parent-repeat.json').write_text(json.dumps(out,indent=2))
   await ctx.close()
  await b.close()
asyncio.run(diag())
