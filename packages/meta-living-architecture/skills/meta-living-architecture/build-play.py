from pathlib import Path
import json, re, hashlib, zipfile
import sys
base=Path(sys.argv[1]); out=Path(sys.argv[2]); skill=base/'skills/meta-living-architecture'; dest=out/'skills/meta-living-architecture'; (dest/'runtime').mkdir(parents=True,exist_ok=True)
# Extension of existing host clock; automatic behavior remains the default.
roof=(skill/'runtime/roof-repair.js').read_text()
def replace(s,a,b):
 assert s.count(a)==1, (a,s.count(a)); return s.replace(a,b,1)
new=replace(roof,'hold=2,repairSeconds=1.25','hold=2,repairSeconds=1.25,autoRepair=true')
new=replace(new,"let phase='intact',clock=0,cycle=0,offsets=depths.map(()=>0);","let phase='intact',clock=0,cycle=0,requested=false,offsets=depths.map(()=>0);")
new=replace(new,"cycle++;if(!commit('falling'","cycle++;requested=false;if(!commit('falling'")
new=replace(new,"return true},step(dt)","return true},requestRepair(){if(phase!=='damaged'||requested)return false;requested=true;return true},step(dt)")
new=replace(new,"if(t>=hold)commit('repairing'","if(t>=hold&&(autoRepair||requested))commit('repairing'")
new=replace(new,"else commit('damaged',t,offsets)","else commit('damaged',Math.min(t,hold),offsets)")
(dest/'runtime/roof-repair.js').write_text(new)
hud='''/* Architecture construction supervisor — no second clock or renderer. */
(function(root){'use strict';
function mount({panel,read,command}){
 const buttons=[...panel.querySelectorAll('button[data-command]')],bar=panel.querySelector('progress'),label=panel.querySelector('[role=status]');
 let previous='';
 function sync(){const s=read();const state=s.state;const phase=s.repair.phase;const waiting=s.queued;const key=[state,phase,waiting,s.started,s.visible].join(':');if(key===previous)return;previous=key;
  for(const b of buttons){const id=b.dataset.command;const allowed=id==='build'?!s.started:id==='damage'?state==='complete'&&phase==='intact'&&!waiting:id==='repair'?phase==='damaged'&&!s.repairQueued:false;b.disabled=!allowed;b.setAttribute('aria-pressed',String(id==='build'&&s.started&&state!=='complete'||id==='damage'&&waiting||id==='repair'&&s.repairQueued&&phase!=='intact'));}
  bar.value=s.visible;bar.max=s.total;bar.dataset.phase=phase;
  label.textContent=waiting?'Ожидание выхода жителя':phase==='falling'?'Падение фрагментов':phase==='damaged'?'Ожидает восстановления':phase==='repairing'?'Восстановление':state==='complete'?'Дом готов':s.started?'Строительство':'Ожидает строительства';
  panel.dataset.phase=phase;panel.dataset.waiting=String(waiting);
 }
 for(const b of buttons){b.addEventListener('click',e=>{e.stopPropagation();if(!b.disabled){command(b.dataset.command);sync();}});b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation()});}
 sync();return Object.freeze({sync});
}
root.MetaArchitectureHUD=Object.freeze({mount});})(globalThis);
'''
# include repairQueued in update key so single repair click is reflected immediately
hud=hud.replace('s.started,s.visible','s.started,s.visible,s.repairQueued')
(dest/'runtime/interactive-hud.js').write_text(hud)
css=(skill/'runtime/glass-ui.css').read_text()+'''\n.meta-glass.architecture-panel{width:188px;max-width:calc(100vw - 28px);padding:9px 11px;display:flex;flex-direction:column;gap:8px;background:rgba(11,22,27,.35);z-index:8;touch-action:manipulation;color:#fff6dd}.architecture-panel .tools{display:flex;justify-content:space-between;gap:8px}.architecture-panel button{display:grid;place-items:center;width:48px;height:48px;padding:8px;cursor:pointer;background:rgba(16,29,33,.50);border-color:#f6e5b66b;color:#fff3ca}.architecture-panel svg{width:29px;height:29px;display:block}.architecture-panel button:disabled{opacity:.32;cursor:default}.architecture-panel button:focus-visible{outline:2px solid #ffe5a1;outline-offset:2px}.architecture-panel button[aria-pressed=true]{opacity:1;border-color:#ecc582;background:#9f673e77}.architecture-panel progress{width:100%;height:4px;appearance:none;border:0;border-radius:4px;background:#17283188;overflow:hidden}.architecture-panel progress::-webkit-progress-bar{background:#17283188}.architecture-panel progress::-webkit-progress-value{background:#e3bb73}.architecture-panel progress::-moz-progress-bar{background:#e3bb73}.architecture-panel progress[data-phase=damaged]::-webkit-progress-value,.architecture-panel progress[data-phase=falling]::-webkit-progress-value{background:#e69c83}.architecture-panel progress[data-phase=repairing]::-webkit-progress-value{background:#91d1bb}.architecture-panel .sr-only{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}.architecture-panel[data-waiting=true]{border-color:#ecc582}@media(prefers-reduced-transparency:reduce){.meta-glass.architecture-panel{background:#14232c;backdrop-filter:none}}\n'''
(dest/'runtime/interactive-hud.css').write_text(css)
icons=[('build','Построить дом','<path d="M3 13 16 3l13 10M7 12v15h18V12M13 27v-9h6v9M3 27h26"/>'),('damage','Повредить крышу','<path d="M3 14 16 4l13 10M7 13v13h18V13M16 4l-3 8 5 3-4 8M3 27h26"/>'),('repair','Восстановить крышу','<path d="m6 25 14-14 4 4L10 29zM16 6l5-3 7 7-4 5-3-4-5-5z"/>')]
panel='<section id="architecture-panel" class="meta-glass architecture-panel" aria-label="Управление строительством"><div class="tools">'+''.join(f'<button type="button" data-command="{i}" aria-label="{label}" title="{label}"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{svg}</svg></button>' for i,label,svg in icons)+'</div><progress value="0" max="101" aria-label="Готовность дома"></progress><span class="sr-only" role="status" aria-live="polite"></span></section>'
s=(skill/'demo.html').read_text();s=replace(s,roof,new)
s=replace(s,'</style></head>',css+'</style></head>');s=replace(s,'</div><script>\n/* Original META roof patch','</div>'+panel+'<script>\n'+(skill/'runtime/glass-anchor.js').read_text()+'\n'+hud+'\n/* Original META roof patch');s=replace(s,'<title>Architecture</title>','<title>Harbor Builder</title>')
s=replace(s,"repairPending=false,repairExitMark=0;","repairPending=false,repairExitMark=0;let manualDamage=false,manualExitTarget=0,manualRepair=false,buildStarted=false,buildClock=0;")
s=replace(s,'depths:roofDebris.map(p=>p.depth),host:', 'depths:roofDebris.map(p=>p.depth),autoRepair:false,host:')
s=replace(s,"repairPhase=tx.phase;repairOffsets=tx.offsets;","repairPhase=tx.phase;repairOffsets=tx.offsets;if(tx.phase==='intact')manualRepair=false;")
s=replace(s,"if(residentExits>=repairExitMark+1)repairPending=true;","if(manualDamage&&residentExits>=manualExitTarget)repairPending=true;")
s=replace(s,"repairPending=false;repairExitMark=residentExits;","repairPending=false;manualDamage=false;repairExitMark=residentExits;")
s=replace(s,"time+=1/60;update(1/60);acc-=1/60;}let t=Math.min(time,buildTimeline.duration);buildAuthority.advance(t);","time+=1/60;if(buildStarted){buildClock=Math.min(buildClock+1/60,buildTimeline.duration);buildAuthority.advance(buildClock);}update(1/60);acc-=1/60;}")
# Preserve source geometry; use actual triangles for occlusion, retaining data in GPU branch only.
s=replace(s,'return {vao,count:this.a.length/10};','return {vao,data:new Float32Array(this.a),count:this.a.length/10};')
# Construction supervisor uses the scene camera; no hidden vessel controls in this mode.
s=replace(s,"addEventListener('keydown',e=>{if(['ArrowUp'","addEventListener('keydown',e=>{if(true)return;if(['ArrowUp'")
# Actual static geometry raycast, cached for 125 ms; from camera to elevated roof anchor.
logic='''
const panel=document.querySelector('#architecture-panel');
const hud=MetaArchitectureHUD.mount({panel,read(){return {...window.metaArchitectureState(),started:buildStarted,queued:manualDamage||repairPending,repairQueued:manualRepair}},command(cmd){if(cmd==='build'&&!buildStarted)buildStarted=true;else if(cmd==='damage'&&entranceOpen&&repairPhase==='intact'&&!manualDamage&&!repairPending){manualDamage=true;manualExitTarget=residentExits+1;}else if(cmd==='repair'&&repairPhase==='damaged'&&!manualRepair){manualRepair=roofCycle.requestRepair();}}});
function rayBlocked(data,offset,eye,dir){if(!data)return false;const ox=eye[0]-offset[0],oy=eye[1]-offset[1],oz=eye[2]-offset[2];const [dx,dy,dz]=dir;for(let i=0;i<data.length;i+=30){const ax=data[i],ay=data[i+1],az=data[i+2],ux=data[i+10]-ax,uy=data[i+11]-ay,uz=data[i+12]-az,vx=data[i+20]-ax,vy=data[i+21]-ay,vz=data[i+22]-az;const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx,det=ux*px+uy*py+uz*pz;if(Math.abs(det)<1e-8)continue;const tx=ox-ax,ty=oy-ay,tz=oz-az,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;const qx=ty*uz-tz*uy,qy=tz*ux-tx*uz,qz=tx*uy-ty*ux,v=(dx*qx+dy*qy+dz*qz)/det;if(v<0||u+v>1)continue;const t=(vx*qx+vy*qy+vz*qz)/det;if(t>.0001&&t<.999)return true;}return false;}
let lastOcclusion=-Infinity,occlusion=false;
function drawHUD(vp,eye,now){hud.sync();const pos=[entrance.x,entrance.y+entrance.h+2.4,entrance.z];if(now-lastOcclusion>125){lastOcclusion=now;const dir=pos.map((p,i)=>p-eye[i]);occlusion=rayBlocked(worldMesh.data,[0,0,0],eye,dir)||visibleBuild().some(p=>rayBlocked(p.mesh.data,p.offset||[0,0,0],eye,dir));}MetaGlass.updateGlassAnchor({element:panel,position:pos,project(p){const a=project(vp,...p);return a?{x:a[0]*innerWidth/W,y:a[1]*innerHeight/H,behind:false}:null},occluded:()=>occlusion,viewport:{width:innerWidth,height:innerHeight},margin:16,gap:12});}
'''
s=replace(s,'let last=performance.now(),acc=0;function draw(now)',logic+'\nlet last=performance.now(),acc=0;function draw(now)')
s=replace(s,'if(cpu){drawCPU(vp,eye);requestAnimationFrame(draw);return;}','drawHUD(vp,eye,now);if(cpu){drawCPU(vp,eye);requestAnimationFrame(draw);return;}')
# Read-only diagnostic through existing state API (no public UI text).
s=replace(s,'...buildAuthority.snapshot(),events:', '...buildAuthority.snapshot(),interactive:{started:buildStarted,queued:manualDamage||repairPending,repairQueued:manualRepair},events:')
(dest/'play.html').write_text(s)
print('play',len(s.encode()))
