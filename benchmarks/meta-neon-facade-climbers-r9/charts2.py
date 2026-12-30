from pathlib import Path
from playwright.sync_api import sync_playwright
import json,math,collections,time,numpy as np
P=Path.cwd();base=P/'NeonProbeR9.html';samples=json.load(open(P.parent/'neon-city-r6-visible/samples-supported.json'))['samples']
g=collections.defaultdict(list)
for s in samples:
 if not s['supported'] or abs(s['normal'][1])>.34 or s['hit']['position'][1]<1.3:continue
 g[s['hit']['instance']].append(s)
rows=[]
for name,ss in g.items():
 ss.sort(key=lambda s:(s['cam']!='hero',s['hit']['distance']))
 selected=[]
 for s in ss:
  v=np.array(s['hit']['position'])
  if any(np.linalg.norm(v-np.array(o['hit']['position']))<.65 for o in selected):continue
  selected.append(s)
  if len(selected)>=65:break
 rows+=selected
print('candidates',len(rows),flush=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':1280,'height':720});p=c.new_page();p.goto(base.as_uri(),wait_until='commit');p.wait_for_function('()=>window.__cityQA&&window.__cityFrames>1',timeout=180000);p.evaluate('__cityQA.pause(true)')
 results=p.evaluate('''rows=>{
 const QA=__cityQA,signs=[...QA.neonStats,...QA.visibilityStats],norm=v=>{let l=Math.hypot(...v);return v.map(x=>x/l)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),charts=[],counts={},reject={}; const bad=n=>reject[n]=(reject[n]||0)+1;
 function cast(origin,n,u,x,y,instance){let pos=add(add(add(origin,mul(u,x)),[0,y,0]),mul(n,.65));let hit=QA.pick(pos,mul(n,-1));if(!hit||hit.instance!==instance||hit.distance>1.18||hit.distance<.16)return null;let hn=QA.surfaceNormal(hit);if(!hn||Math.abs(dot(hn,n))<.62)return null;return .65-hit.distance;}
 function rect(s,o,n,u){let [a,b]=s.bounds,vs=Array.from({length:8},(_,i)=>sub([i&1?b[0]:a[0],i&2?b[1]:a[1],i&4?b[2]:a[2]],o));let zz=vs.map(v=>dot(v,n));if(Math.min(...zz)>1.4||Math.max(...zz)<-.35)return null;let xx=vs.map(v=>dot(v,u)),yy=vs.map(v=>v[1]);return [Math.min(...xx)-.16,Math.min(...yy)-.16,Math.max(...xx)+.16,Math.max(...yy)+.16]}
 for(let s of rows){let name=s.hit.instance;if((counts[name]||0)>=4)continue;let n=norm([s.normal[0],0,s.normal[2]]),u=[n[2],0,-n[0]],o=s.hit.position.slice(),eye=s.eye;if(dot(n,sub(eye,o))<0){n=mul(n,-1);u=mul(u,-1)}
  if(charts.some(q=>q.name===name&&Math.hypot(...sub(q.origin,o))<2.25))continue;
  const nx=10,ny=15,x0=-.9,y0=-1.4,dx=.2,dy=.2;
  let rects=signs.filter(x=>x.source===name).map(x=>rect(x,o,n,u)).filter(Boolean);
  let vals=[],valid=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let x=x0+i*dx,y=y0+j*dy,d=cast(o,n,u,x,y,name);if(d!==null)valid++;vals.push(d)}
  if(valid/(nx*ny)<.10){bad("rays");continue}
  let cells=[],good=0;for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let a=[vals[j*nx+i],vals[j*nx+i+1],vals[(j+1)*nx+i],vals[(j+1)*nx+i+1]],x=x0+i*dx,y=y0+j*dy;let ok=a.every(x=>x!==null)&&Math.max(...a)-Math.min(...a)<.24&&!rects.some(r=>x<r[2]&&x+dx>r[0]&&y<r[3]&&y+dy>r[1]);cells.push(ok);if(ok)good++}
  let W=nx-1,H=ny-1,seen=new Set(),comps=[];
  function neighbors(k){let i=k%W,j=Math.floor(k/W);return [i>0?k-1:-1,i<W-1?k+1:-1,j>0?k-W:-1,j<H-1?k+W:-1].filter(v=>v>=0&&cells[v]);}
  for(let k=0;k<cells.length;k++)if(cells[k]&&!seen.has(k)){let q=[k];seen.add(k);for(let i=0;i<q.length;i++)for(let v of neighbors(q[i]))if(!seen.has(v)){q.push(v);seen.add(v)}comps.push(q)}
  comps.sort((a,b)=>b.length-a.length);let comp=comps.find(c=>c.length>=10&&Math.max(...c.map(k=>Math.floor(k/W)))-Math.min(...c.map(k=>Math.floor(k/W)))>=4);
  if(!comp){bad("component");continue}
  const center=k=>[x0+(k%W+.5)*dx,y0+(Math.floor(k/W)+.5)*dy];
  const best=c=>c.sort((a,b)=>Math.abs(center(a)[0])-Math.abs(center(b)[0]))[0];
  let minJ=Math.min(...comp.map(k=>Math.floor(k/W))),maxJ=Math.max(...comp.map(k=>Math.floor(k/W)));let start=best(comp.filter(k=>Math.floor(k/W)===minJ)),end=best(comp.filter(k=>Math.floor(k/W)===maxJ));
  let pred=new Map([[start,-1]]),queue=[start];for(let i=0;i<queue.length&&!pred.has(end);i++)for(let v of neighbors(queue[i]))if(!pred.has(v)){pred.set(v,queue[i]);queue.push(v)}
  if(!pred.has(end)){bad("path");continue}
  let route=[];for(let k=end;k>=0;k=pred.get(k))route.push(k);route.reverse();let path=route.map(center);if(path.length<5){bad("short");continue}
  // If a genuine ledge is near the upper attachment, grow cascading down; otherwise establish climbing path from lower source wall contact.
  function rootAt(x,y){let depth=cast(o,n,u,x,y,name);if(depth===null)return null;let pw=add(add(add(o,mul(u,x)),[0,y,0]),mul(n,depth));let h=QA.pick(add(pw,add(mul(n,.10),[0,.10,0])),[0,-1,0]);return {depth,pos:pw,ledge:!!(h&&h.distance<.6&&Math.abs(QA.surfaceNormal(h)?.[1]||0)>.7)}}
  let r0=rootAt(...path[0]),r1=rootAt(...path.at(-1));if(!r0||!r1){bad("root");continue}
  let root=r0;if(r1.ledge&&!r0.ledge){path.reverse();root=r1}
  // Source plant clearance is limited to connected cells, not simply whole chart.
  const validCells=cells.map((v,k)=>v&&comp.includes(k));
  charts.push({name,origin:o,normal:n,right:u,x0,y0,dx,dy,nx,ny,depth:vals,validCells,rects,path,root,valid:valid/(nx*ny),component:comp.length,sourceCamera:s.cam,sourceDistance:s.hit.distance});counts[name]=(counts[name]||0)+1;
 }
 return{charts,counts,reject,signs};
 }''',rows)
 print('charts',len(results['charts']),results['counts'],results['reject'],flush=True);(P/'charts2.json').write_text(json.dumps(results,indent=1));b.close()
